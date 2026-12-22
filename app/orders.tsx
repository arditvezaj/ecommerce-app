import Ionicons from "@expo/vector-icons/Ionicons";
import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, FlatList, Pressable, ScrollView, View } from "react-native";

import { Chip, StatusBadge } from "@/components/ui/Bits";
import { Button } from "@/components/ui/Button";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { radius, screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useRefreshControl } from "@/hooks/useRefreshControl";
import { useFormatDate, useMoney } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { api, queryKeys } from "@/lib/api/store";
import type { Order, OrderStatus } from "@/lib/api/types";
import { useT, type TranslationKey } from "@/lib/i18n";

const STATUS_LABELS: Record<OrderStatus, TranslationKey> = {
  pending: "ui.statusPending",
  processing: "ui.statusProcessing",
  shipped: "ui.statusShipped",
  delivered: "ui.statusDelivered",
  cancelled: "ui.statusCancelled",
  refunded: "ui.statusRefunded",
};

const FILTERS: (OrderStatus | undefined)[] = [undefined, "pending", "processing", "shipped", "delivered", "cancelled"];

export default function OrdersScreen() {
  const t = useT();
  const bottomPadding = useBottomPadding();
  const { colors } = useTheme();
  const [status, setStatus] = useState<OrderStatus | undefined>();
  const orders = useInfiniteQuery({
    queryKey: queryKeys.orders(status),
    queryFn: ({ pageParam }) => api.orders.list({ page: pageParam, pageSize: 15, status }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.page < last.meta.totalPages ? last.meta.page + 1 : undefined),
    placeholderData: keepPreviousData,
  });
  const refreshControl = useRefreshControl(() => orders.refetch());
  const items = orders.data?.pages.flatMap((page) => page.data) ?? [];

  return (
    <FlatList
      data={items}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ padding: screenPadding, gap: spacing.md, flexGrow: 1, paddingBottom: bottomPadding }}
      ListHeaderComponent={
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.sm }} style={{ marginHorizontal: -screenPadding }}>
          <View style={{ width: screenPadding - spacing.sm }} />
          {FILTERS.map((filter) => (
            <Chip key={filter ?? "all"} label={filter ? t(STATUS_LABELS[filter]) : t("orders.filterAll")} selected={status === filter} onPress={() => setStatus(filter)} />
          ))}
          <View style={{ width: screenPadding - spacing.sm }} />
        </ScrollView>
      }
      renderItem={({ item }) => <OrderCard order={item} />}
      onEndReached={() => orders.hasNextPage && !orders.isFetchingNextPage && void orders.fetchNextPage()}
      refreshControl={refreshControl}
      ListFooterComponent={orders.isFetchingNextPage ? <ActivityIndicator color={colors.textSubtle} /> : undefined}
      ListEmptyComponent={
        orders.isLoading ? (
          <ListSkeleton variant="order" count={4} padded={false} />
        ) : orders.error ? (
          <ErrorState error={orders.error} onRetry={() => orders.refetch()} />
        ) : (
          <EmptyState
            icon="receipt-outline"
            title={status ? t("orders.emptyFilteredTitle", { status: t(STATUS_LABELS[status]) }) : t("orders.emptyTitle")}
            message={status ? t("orders.emptyFilteredMessage") : t("orders.emptyMessage")}
            action={status ? undefined : <Button title={t("orders.startShopping")} variant="outline" size="sm" onPress={() => router.navigate("/search")} />}
          />
        )
      }
    />
  );
}

function OrderCard({ order }: { order: Order }) {
  const t = useT();
  const formatDate = useFormatDate();
  const { colors } = useTheme();
  const money = useMoney();
  const count = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const statusKey = STATUS_LABELS[order.status] as TranslationKey | undefined;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("orders.cardLabel", { number: order.orderNumber, status: statusKey ? t(statusKey) : order.status })}
      onPress={() => router.push({ pathname: "/orders/[id]", params: { id: order.id } })}
      style={({ pressed }) => ({ gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, borderCurve: "continuous", backgroundColor: colors.surface, opacity: pressed ? 0.85 : 1 })}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm }}>
        <View style={{ gap: 2, flex: 1 }}>
          <Text variant="headline">{order.orderNumber}</Text>
          <Text variant="footnote" tone="muted">
            {formatDate(order.createdAt)}
          </Text>
        </View>
        <StatusBadge status={order.status} />
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
        {order.items.slice(0, 4).map((item) => (
          <RemoteImage key={item.id} uri={item.imageUrl} alt={item.name} style={{ width: 44, height: 52, borderRadius: radius.sm }} iconSize={14} />
        ))}
        {order.items.length > 4 ? (
          <Text variant="footnote" tone="muted">
            +{order.items.length - 4}
          </Text>
        ) : null}
        <View style={{ flex: 1 }} />
        <View style={{ alignItems: "flex-end" }}>
          <Text variant="headline">{money(order.total)}</Text>
          <Text variant="caption" tone="subtle">
            {t.plural("orders.itemCount", count)}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={16} color={colors.textSubtle} />
      </View>
    </Pressable>
  );
}
