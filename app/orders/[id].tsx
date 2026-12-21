import Ionicons from "@expo/vector-icons/Ionicons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, Stack, useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { ActivityIndicator, Alert, Pressable, ScrollView, View } from "react-native";

import { Row, Section, StatusBadge, SummaryLine } from "@/components/ui/Bits";
import { Button } from "@/components/ui/Button";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { OrderDetailSkeleton } from "@/components/ui/Skeleton";
import { ErrorState, InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { radius, screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useRefreshControl } from "@/hooks/useRefreshControl";
import { useFormatDate, useMoney } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { errorMessage } from "@/lib/api/client";
import { api, queryKeys } from "@/lib/api/store";
import { resolveServerUrl } from "@/lib/config";
import { formatAddress } from "@/lib/format";
import { useT, type TranslationKey } from "@/lib/i18n";

const STEPS = ["pending", "processing", "shipped", "delivered"] as const;

const STATUS_LABELS: Record<string, TranslationKey> = {
  pending: "ui.statusPending",
  processing: "ui.statusProcessing",
  shipped: "ui.statusShipped",
  delivered: "ui.statusDelivered",
  cancelled: "ui.statusCancelled",
  refunded: "ui.statusRefunded",
};

const PAYMENT_LABELS: Record<string, TranslationKey> = {
  pending: "orders.payment_pending",
  paid: "orders.payment_paid",
  failed: "orders.payment_failed",
  refunded: "orders.payment_refunded",
};

export default function OrderScreen() {
  const t = useT();
  const formatDate = useFormatDate();
  const bottomPadding = useBottomPadding();
  const { id, placed } = useLocalSearchParams<{ id: string; placed?: string }>();
  const { colors } = useTheme();
  const money = useMoney();
  const queryClient = useQueryClient();
  const order = useQuery({ queryKey: queryKeys.order(id), queryFn: () => api.orders.get(id) });
  const refreshControl = useRefreshControl(() => order.refetch());

  const cancel = useMutation({
    mutationFn: () => api.orders.cancel(id),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.order(id), updated);
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (error) => Alert.alert(t("orders.cancelFailed"), errorMessage(error)),
  });

  // The PDF needs a bearer token, which a browser can't send, so ask for a short-lived signed
  // link each time. The server builds it from its PUBLIC_BASE_URL, which may be `localhost`
  // in development: resolveServerUrl points it at the API host this device actually reaches.
  const invoice = useMutation({
    mutationFn: () => api.orders.invoiceLink(id),
    onSuccess: async ({ url }) => {
      await WebBrowser.openBrowserAsync(resolveServerUrl(url) ?? url);
    },
    onError: (error) => Alert.alert(t("orders.invoiceFailed"), errorMessage(error)),
  });

  if (order.data === undefined) {
    return order.error ? <ErrorState error={order.error} onRetry={() => order.refetch()} /> : <OrderDetailSkeleton />;
  }
  const data = order.data;
  const closed = data.status === "cancelled" || data.status === "refunded";
  const stepIndex = STEPS.indexOf(data.status as (typeof STEPS)[number]);
  const paymentKey = PAYMENT_LABELS[data.paymentStatus];

  // Timeline labels come from the server in English, keyed by status; translate the ones we know.
  const timelineLabel = (event: { status: string; label: string }) => {
    if (event.status === "pending") return t("orders.timelinePlaced");
    const key = STATUS_LABELS[event.status];
    return key ? t(key) : event.label;
  };

  const confirmCancel = () =>
    Alert.alert(t("orders.cancelTitle"), t("orders.cancelMessage"), [
      { text: t("orders.keepOrder"), style: "cancel" },
      { text: t("orders.cancelOrder"), style: "destructive", onPress: () => cancel.mutate() },
    ]);

  return (
    <ScrollView
      contentContainerStyle={{ padding: screenPadding, gap: spacing.xl, paddingBottom: bottomPadding }}
      refreshControl={refreshControl}
    >
      <Stack.Screen options={{ title: data.orderNumber }} />

      {placed === "1" ? (
        <View style={{ alignItems: "center", gap: spacing.sm, padding: spacing.xl, borderRadius: radius.xl, backgroundColor: colors.accentSoft }}>
          <Ionicons name="checkmark-circle" size={44} color={colors.accent} />
          <Text variant="title">{t("orders.thankYou")}</Text>
          <Text variant="subhead" tone="muted" style={{ textAlign: "center" }}>
            {t("orders.placedMessage", { number: data.orderNumber })}
          </Text>
          <Button title={t("orders.continueShopping")} variant="outline" size="sm" onPress={() => router.navigate("/")} style={{ marginTop: spacing.xs }} />
        </View>
      ) : null}

      {/* Status */}
      <View style={{ gap: spacing.lg, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <View style={{ gap: 2 }}>
            <Text variant="caption" tone="subtle">
              {t("orders.placedOn", { date: formatDate(data.createdAt, true) })}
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
                    <Text variant="caption" tone={done ? "default" : "subtle"} style={{ textAlign: "center" }}>
                      {t(STATUS_LABELS[step])}
                    </Text>
                  </View>
                  {index < STEPS.length - 1 ? <View style={{ flex: 1, height: 2, marginBottom: 18, backgroundColor: index < stepIndex ? colors.accent : colors.surfaceMuted }} /> : null}
                </View>
              );
            })}
          </View>
        ) : null}
        <Text variant="footnote" tone="muted">
          {t("orders.paymentLabel")} <Text variant="footnote" style={paymentKey ? undefined : { textTransform: "capitalize" }}>{paymentKey ? t(paymentKey) : data.paymentStatus}</Text>
          {data.paymentMethod?.name ? ` · ${data.paymentMethod.name}` : ""}
        </Text>
      </View>

      {/* Items */}
      <View style={{ gap: spacing.sm }}>
        <Text variant="overline" tone="muted">
          {t("orders.items")}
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
        <SummaryLine label={t("common.subtotal")} value={money(data.subtotal)} />
        {data.discountTotal > 0 ? <SummaryLine label={data.couponCode ? t("orders.discountWithCode", { code: data.couponCode }) : t("common.discount")} value={`−${money(data.discountTotal)}`} tone="success" /> : null}
        <SummaryLine label={`${t("common.shipping")}${data.shippingMethod?.name ? ` · ${data.shippingMethod.name}` : ""}`} value={data.shippingTotal === 0 ? t("common.free") : money(data.shippingTotal)} />
        {data.taxTotal > 0 ? <SummaryLine label={t("common.tax")} value={money(data.taxTotal)} /> : null}
        <SummaryLine label={t("common.total")} value={money(data.total)} strong />
      </View>

      {/* Invoice */}
      {data.invoice ? (
        <Section title={t("orders.invoice")}>
          <Row
            first
            icon="document-text-outline"
            title={t("orders.viewInvoice")}
            subtitle={t("orders.invoiceIssued", { number: data.invoice.number, date: formatDate(data.invoice.issuedAt) })}
            onPress={invoice.isPending ? undefined : () => invoice.mutate()}
            trailing={invoice.isPending ? <ActivityIndicator size="small" color={colors.textSubtle} /> : undefined}
          />
        </Section>
      ) : null}

      {/* Delivery */}
      <View style={{ gap: spacing.sm }}>
        <Text variant="overline" tone="muted">
          {t("orders.deliveryAddress")}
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

      {data.customerNote ? <InlineNotice tone="accent" message={t("orders.note", { note: data.customerNote })} /> : null}

      {/* Timeline */}
      {data.timeline.length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          <Text variant="overline" tone="muted">
            {t("orders.history")}
          </Text>
          <View style={{ padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface, gap: spacing.lg }}>
            {[...data.timeline].reverse().map((event, index) => (
              <View key={event.id} style={{ flexDirection: "row", gap: spacing.md }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, marginTop: 5, backgroundColor: index === 0 ? colors.accent : colors.textSubtle }} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text variant="callout">{timelineLabel(event)}</Text>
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

      {data.canCancel ? <Button title={t("orders.cancelOrder")} variant="danger" fullWidth loading={cancel.isPending} onPress={confirmCancel} /> : null}
    </ScrollView>
  );
}
