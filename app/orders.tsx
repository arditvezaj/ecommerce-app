import Ionicons from "@expo/vector-icons/Ionicons";
import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, View } from "react-native";

import { Chip, StatusBadge } from "@/components/ui/Bits";
import { Button } from "@/components/ui/Button";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { radius, screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { formatDate, useMoney } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { api, queryKeys } from "@/lib/api/store";
import type { Order, OrderStatus } from "@/lib/api/types";

const FILTERS: { label: string; status?: OrderStatus }[] = [
  { label: "All" },
  { label: "Pending", status: "pending" },
  { label: "Processing", status: "processing" },
  { label: "Shipped", status: "shipped" },
  { label: "Delivered", status: "delivered" },
  { label: "Cancelled", status: "cancelled" },
];

export default function OrdersScreen() {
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
            <Chip key={filter.label} label={filter.label} selected={status === filter.status} onPress={() => setStatus(filter.status)} />
          ))}
          <View style={{ width: screenPadding - spacing.sm }} />
        </ScrollView>
      }
      renderItem={({ item }) => <OrderCard order={item} />}
      onEndReached={() => orders.hasNextPage && !orders.isFetchingNextPage && void orders.fetchNextPage()}
      refreshControl={<RefreshControl refreshing={orders.isRefetching && !orders.isFetchingNextPage} onRefresh={() => void orders.refetch()} tintColor={colors.textMuted} />}
      ListFooterComponent={orders.isFetchingNextPage ? <ActivityIndicator color={colors.textSubtle} /> : undefined}
      ListEmptyComponent={
        orders.isLoading ? (
          <LoadingState />
        ) : orders.error ? (
          <ErrorState error={orders.error} onRetry={() => orders.refetch()} />
        ) : (
          <EmptyState
            icon="receipt-outline"
            title={status ? `No ${status} orders` : "No orders yet"}
            message={status ? "Try another filter." : "When you place an order, you can track it here."}
            action={status ? undefined : <Button title="Start shopping" variant="outline" size="sm" onPress={() => router.navigate("/search")} />}
          />
        )
      }
    />
  );
}

function OrderCard({ order }: { order: Order }) {
  const { colors } = useTheme();
  const money = useMoney();
  const count = order.items.reduce((sum, item) => sum + item.quantity, 0);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Order ${order.orderNumber}, ${order.status}`}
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
            {count} {count === 1 ? "item" : "items"}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={16} color={colors.textSubtle} />
      </View>
    </Pressable>
  );
}
