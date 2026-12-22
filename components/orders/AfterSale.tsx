import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { ActivityIndicator, View } from "react-native";

import { Row, Section, StatusBadge } from "@/components/ui/Bits";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { radius, spacing } from "@/constants/theme";
import { useFormatDate, useMoney } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { showAlert } from "@/lib/alert";
import { errorMessage } from "@/lib/api/client";
import { api, queryKeys } from "@/lib/api/store";
import type { Order, OrderRefund } from "@/lib/api/types";
import { openFile } from "@/lib/files";
import { useT } from "@/lib/i18n";
import { ReturnCard } from "./ReturnCard";

/** Every parcel of an order, with its tracking link. */
export function Parcels({ order }: { order: Order }) {
  const t = useT();
  const { colors } = useTheme();
  const formatDate = useFormatDate();
  const track = async (url: string) => {
    try {
      await WebBrowser.openBrowserAsync(url);
    } catch (error) {
      showAlert(t("orders.trackFailed"), errorMessage(error));
    }
  };
  if (!order.shipments?.length) return null;

  return (
    <View style={{ gap: spacing.sm }}>
      <Text variant="overline" tone="muted">
        {t("orders.parcels")}
      </Text>
      {order.shipments.map((parcel, index) => (
        <View key={parcel.id} style={{ gap: spacing.sm, padding: spacing.lg, borderRadius: radius.lg, borderCurve: "continuous", backgroundColor: colors.surface }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm }}>
            <Text variant="headline" style={{ flex: 1 }}>
              {parcel.carrier ?? t("orders.parcel", { number: index + 1 })}
            </Text>
            <StatusBadge status={parcel.status === "failed" ? "shipment_failed" : parcel.status} />
          </View>
          <Text variant="footnote" tone="muted">
            {parcel.items.map((line) => `${line.quantity} × ${order.items.find((item) => item.id === line.orderItemId)?.name ?? ""}`).join(", ")}
          </Text>
          {parcel.trackingNumber ? (
            <Text variant="footnote" tone="muted">
              {t("orders.trackingNumber")}:{" "}
              <Text variant="footnote" selectable>
                {parcel.trackingNumber}
              </Text>
            </Text>
          ) : null}
          <Text variant="caption" tone="subtle">
            {parcel.deliveredAt ? t("orders.parcelDelivered", { date: formatDate(parcel.deliveredAt) }) : t("orders.parcelShipped", { date: formatDate(parcel.shippedAt) })}
          </Text>
          {/* Only web links: the address comes from whoever sent the parcel. */}
          {parcel.trackingUrl && /^https?:\/\//i.test(parcel.trackingUrl) ? (
            <Button title={t("orders.track")} icon="navigate-outline" variant="outline" size="sm" onPress={() => void track(parcel.trackingUrl!)} style={{ alignSelf: "flex-start" }} />
          ) : null}
        </View>
      ))}
    </View>
  );
}

/** Money given back. The credit note needs an account: the server has no guest link for it. */
export function Refunds({ order, isGuest }: { order: Order; isGuest: boolean }) {
  const t = useT();
  if (!order.refunds?.length) return null;
  return (
    <Section title={t("orders.refunds")}>
      {order.refunds.map((refund, index) => (
        <RefundRows key={refund.id} order={order} refund={refund} first={index === 0} isGuest={isGuest} />
      ))}
    </Section>
  );
}

function RefundRows({ order, refund, first, isGuest }: { order: Order; refund: OrderRefund; first: boolean; isGuest: boolean }) {
  const t = useT();
  const { colors } = useTheme();
  const money = useMoney();
  const formatDate = useFormatDate();
  const note = useMutation({
    mutationFn: async () => openFile({ name: `${refund.creditNoteNumber}.pdf`, mimeType: "application/pdf", data: await api.orders.creditNote(order.id, refund.id) }),
    onError: (error) => showAlert(t("orders.creditNoteFailed"), errorMessage(error)),
  });
  const details = [refund.completedAt ? formatDate(refund.completedAt) : null, refund.giftCardAmount > 0 ? t("orders.refundToGiftCard", { amount: money(refund.giftCardAmount) }) : null].filter(Boolean);
  return (
    <>
      <Row first={first} icon="cash-outline" title={t("orders.refundOf", { amount: money(refund.amount) })} subtitle={details.join(" · ") || undefined} />
      {refund.creditNoteNumber && !isGuest ? (
        <Row
          icon="document-text-outline"
          title={t("orders.creditNote", { number: refund.creditNoteNumber })}
          onPress={note.isPending ? undefined : () => note.mutate()}
          trailing={note.isPending ? <ActivityIndicator size="small" color={colors.textSubtle} /> : undefined}
        />
      ) : null}
    </>
  );
}

/** The order's returns, and the way to start one while something can still go back. */
export function OrderReturns({ order, guestToken }: { order: Order; guestToken?: string }) {
  const t = useT();
  const formatDate = useFormatDate();
  const wasDelivered = Boolean(order.canRequestReturn || order.deliveredAt);
  const returns = useQuery({
    queryKey: queryKeys.orderReturns(order.id),
    queryFn: () => (guestToken ? api.guestOrders.returns(order.id, guestToken) : api.orders.returns(order.id)),
    enabled: wasDelivered,
  });
  const eligibility = useQuery({
    queryKey: queryKeys.returnEligibility(order.id),
    queryFn: () => (guestToken ? api.guestOrders.returnEligibility(order.id, guestToken) : api.orders.returnEligibility(order.id)),
    enabled: Boolean(order.canRequestReturn),
  });
  const canReturn = eligibility.data?.canReturn;
  if (!returns.data?.length && !canReturn) return null;

  return (
    <View style={{ gap: spacing.sm }}>
      <Text variant="overline" tone="muted">
        {t("returns.title")}
      </Text>
      {returns.data?.map((item) => <ReturnCard key={item.id} item={item} guest={Boolean(guestToken)} />)}
      {canReturn ? (
        <>
          <Button
            title={t("returns.request")}
            icon="return-down-back-outline"
            variant="outline"
            fullWidth
            onPress={() => router.push({ pathname: "/orders/[id]/return", params: { id: order.id, ...(guestToken ? { guest: "1" } : {}) } })}
          />
          {eligibility.data?.returnUntil ? (
            <Text variant="footnote" tone="subtle">
              {t("returns.until", { date: formatDate(eligibility.data.returnUntil) })}
            </Text>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

/** Puts the order's products in the cart and says what had to stay out. */
export function OrderAgain({ order }: { order: Order }) {
  const t = useT();
  const queryClient = useQueryClient();
  const reorder = useMutation({
    mutationFn: () => api.orders.reorder(order.id),
    onSuccess: ({ skipped, ...cart }) => {
      queryClient.setQueryData(queryKeys.cart(), cart);
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
      // The server lists what it refused; products that no longer exist aren't even in its list.
      const left = [
        ...skipped.map((line) => {
          const item = order.items.find((entry) => entry.productId === line.productId && (entry.variantId ?? null) === (line.variantId ?? null));
          return `${item?.name ?? ""}: ${line.reason}`;
        }),
        ...order.items.filter((item) => !item.productId).map((item) => `${item.name}: ${t("orders.productGone")}`),
      ];
      const nothingAdded = left.length >= order.items.length;
      if (left.length) showAlert(t(nothingAdded ? "orders.allSkipped" : "orders.someSkipped"), left.join("\n"));
      if (!nothingAdded) router.navigate("/cart");
    },
    onError: (error) => showAlert(t("orders.orderAgainFailed"), errorMessage(error)),
  });
  return <Button title={t("orders.orderAgain")} icon="refresh-outline" variant="secondary" fullWidth loading={reorder.isPending} onPress={() => reorder.mutate()} />;
}
