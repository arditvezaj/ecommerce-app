import Ionicons from "@expo/vector-icons/Ionicons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { Alert, Pressable, RefreshControl, ScrollView, View } from "react-native";

import { StatusBadge, SummaryLine } from "@/components/ui/Bits";
import { Button } from "@/components/ui/Button";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { ErrorState, InlineNotice, LoadingState } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { radius, screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { formatDate, useMoney } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { errorMessage } from "@/lib/api/client";
import { api, queryKeys } from "@/lib/api/store";
import { formatAddress } from "@/lib/format";

const STEPS = ["pending", "processing", "shipped", "delivered"] as const;

export default function OrderScreen() {
  const bottomPadding = useBottomPadding();
  const { id, placed } = useLocalSearchParams<{ id: string; placed?: string }>();
  const { colors } = useTheme();
  const money = useMoney();
  const queryClient = useQueryClient();
  const order = useQuery({ queryKey: queryKeys.order(id), queryFn: () => api.orders.get(id) });

  const cancel = useMutation({
    mutationFn: () => api.orders.cancel(id),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.order(id), updated);
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (error) => Alert.alert("Couldn't cancel", errorMessage(error)),
  });

  if (order.data === undefined) {
    return order.error ? <ErrorState error={order.error} onRetry={() => order.refetch()} /> : <LoadingState />;
  }
  const data = order.data;
  const closed = data.status === "cancelled" || data.status === "refunded";
  const stepIndex = STEPS.indexOf(data.status as (typeof STEPS)[number]);

  const confirmCancel = () =>
    Alert.alert("Cancel this order?", "Items go back in stock and any promo code is released.", [
      { text: "Keep order", style: "cancel" },
      { text: "Cancel order", style: "destructive", onPress: () => cancel.mutate() },
    ]);

  return (
    <ScrollView
      contentContainerStyle={{ padding: screenPadding, gap: spacing.xl, paddingBottom: bottomPadding }}
      refreshControl={<RefreshControl refreshing={order.isRefetching} onRefresh={() => void order.refetch()} tintColor={colors.textMuted} />}
    >
      <Stack.Screen options={{ title: data.orderNumber }} />

      {placed === "1" ? (
        <View style={{ alignItems: "center", gap: spacing.sm, padding: spacing.xl, borderRadius: radius.xl, backgroundColor: colors.accentSoft }}>
          <Ionicons name="checkmark-circle" size={44} color={colors.accent} />
          <Text variant="title">Thank you!</Text>
          <Text variant="subhead" tone="muted" style={{ textAlign: "center" }}>
            Your order {data.orderNumber} has been placed. We’ll notify you when it ships.
          </Text>
          <Button title="Continue shopping" variant="outline" size="sm" onPress={() => router.navigate("/")} style={{ marginTop: spacing.xs }} />
        </View>
      ) : null}

      {/* Status */}
      <View style={{ gap: spacing.lg, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <View style={{ gap: 2 }}>
            <Text variant="caption" tone="subtle">
              Placed {formatDate(data.createdAt, true)}
            </Text>
            <Text variant="headline">{money(data.total)}</Text>
          </View>
          <StatusBadge status={data.status} />
        </View>
        {!closed ? (
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            {STEPS.map((step, index) => {
              const done = index <= stepIndex;
              return (
                <View key={step} style={{ flex: index === STEPS.length - 1 ? 0 : 1, flexDirection: "row", alignItems: "center" }}>
                  <View style={{ alignItems: "center", gap: spacing.xs, width: 64, marginHorizontal: -16 }}>
                    <View style={{ width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: done ? colors.accent : colors.surfaceMuted }}>
                      {done ? <Ionicons name="checkmark" size={14} color="#FFFFFF" /> : null}
                    </View>
                    <Text variant="caption" tone={done ? "default" : "subtle"} style={{ textTransform: "capitalize" }}>
                      {step}
                    </Text>
                  </View>
                  {index < STEPS.length - 1 ? <View style={{ flex: 1, height: 2, marginBottom: 18, backgroundColor: index < stepIndex ? colors.accent : colors.surfaceMuted }} /> : null}
                </View>
              );
            })}
          </View>
        ) : null}
        <Text variant="footnote" tone="muted">
          Payment: <Text variant="footnote" style={{ textTransform: "capitalize" }}>{data.paymentStatus}</Text>
          {data.paymentMethod?.name ? ` · ${data.paymentMethod.name}` : ""}
        </Text>
      </View>

      {/* Items */}
      <View style={{ gap: spacing.sm }}>
        <Text variant="overline" tone="muted">
          Items
        </Text>
        <View style={{ borderRadius: radius.lg, backgroundColor: colors.surface, overflow: "hidden" }}>
          {data.items.map((item, index) => (
            <Pressable
              key={item.id}
              disabled={!item.productId}
              onPress={() => item.productId && router.push({ pathname: "/product/[id]", params: { id: item.productId } })}
              style={{ flexDirection: "row", gap: spacing.md, padding: spacing.md, borderTopWidth: index === 0 ? 0 : 0.5, borderTopColor: colors.border }}
            >
              <RemoteImage uri={item.imageUrl} alt={item.name} style={{ width: 56, height: 66, borderRadius: radius.sm }} iconSize={16} />
              <View style={{ flex: 1, gap: 2, justifyContent: "center" }}>
                <Text variant="callout" numberOfLines={2}>
                  {item.name}
                </Text>
                <Text variant="footnote" tone="muted">
                  {item.quantity} × {money(item.unitPrice)}
                </Text>
              </View>
              <Text variant="callout" style={{ alignSelf: "center" }}>
                {money(item.totalPrice)}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Totals */}
      <View style={{ gap: spacing.sm, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface }}>
        <SummaryLine label="Subtotal" value={money(data.subtotal)} />
        {data.discountTotal > 0 ? <SummaryLine label={`Discount${data.couponCode ? ` (${data.couponCode})` : ""}`} value={`−${money(data.discountTotal)}`} tone="success" /> : null}
        <SummaryLine label={`Shipping${data.shippingMethod?.name ? ` · ${data.shippingMethod.name}` : ""}`} value={data.shippingTotal === 0 ? "Free" : money(data.shippingTotal)} />
        {data.taxTotal > 0 ? <SummaryLine label="Tax" value={money(data.taxTotal)} /> : null}
        <SummaryLine label="Total" value={money(data.total)} strong />
      </View>

      {/* Delivery */}
      <View style={{ gap: spacing.sm }}>
        <Text variant="overline" tone="muted">
          Delivery address
        </Text>
        <View style={{ gap: 2, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface }}>
          {data.shippingAddress.name ? <Text variant="callout">{data.shippingAddress.name}</Text> : null}
          <Text variant="subhead" tone="muted">
            {formatAddress(data.shippingAddress)}
          </Text>
          {data.shippingAddress.phone ? (
            <Text variant="subhead" tone="muted">
              {data.shippingAddress.phone}
            </Text>
          ) : null}
        </View>
      </View>

      {data.customerNote ? <InlineNotice tone="accent" message={`Note: ${data.customerNote}`} /> : null}

      {/* Timeline */}
      {data.timeline.length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          <Text variant="overline" tone="muted">
            History
          </Text>
          <View style={{ padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface, gap: spacing.lg }}>
            {[...data.timeline].reverse().map((event, index) => (
              <View key={event.id} style={{ flexDirection: "row", gap: spacing.md }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, marginTop: 5, backgroundColor: index === 0 ? colors.accent : colors.textSubtle }} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text variant="callout">{event.label}</Text>
                  {event.description ? (
                    <Text variant="footnote" tone="muted">
                      {event.description}
                    </Text>
                  ) : null}
                  <Text variant="caption" tone="subtle">
                    {formatDate(event.happenedAt, true)}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {data.canCancel ? <Button title="Cancel order" variant="danger" fullWidth loading={cancel.isPending} onPress={confirmCancel} /> : null}
    </ScrollView>
  );
}
