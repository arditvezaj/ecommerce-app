import { useMutation } from "@tanstack/react-query";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Linking, ScrollView, View } from "react-native";

import { MarkPaid, StaffAfterSale, StaffParcels } from "@/components/staff/OrderParts";
import { paymentLabel, Row, Section, StatusBadge, SummaryLine } from "@/components/ui/Bits";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { KeyboardAvoider, keyboardScrollProps } from "@/components/ui/KeyboardAvoider";
import { OrderDetailSkeleton } from "@/components/ui/Skeleton";
import { ErrorState, InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { radius, screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useRefreshControl } from "@/hooks/useRefreshControl";
import { useStaffOrder } from "@/hooks/useStaffOrder";
import { useFormatDate, useMoney } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { showAlert } from "@/lib/alert";
import { errorMessage } from "@/lib/api/client";
import { staffApi, type StaffOrder, type StaffOrderStatus } from "@/lib/api/staff";
import { formatAddress } from "@/lib/format";
import { useT, type TranslationKey } from "@/lib/i18n";
import { isPaid, moneyLeftToRefund } from "@/lib/staffOrder";
import { useStaff } from "@/providers/StaffProvider";

/** The next fulfilment step from each status, and its button label. */
const NEXT_STEP: Partial<Record<StaffOrderStatus, { status: StaffOrderStatus; label: TranslationKey; icon: "cube-outline" | "paper-plane-outline" | "checkmark-done-outline" }>> = {
  pending: { status: "processing", label: "staff.actionStartPacking", icon: "cube-outline" },
  processing: { status: "shipped", label: "staff.actionMarkShipped", icon: "paper-plane-outline" },
  shipped: { status: "delivered", label: "staff.actionMarkDelivered", icon: "checkmark-done-outline" },
};

export default function StaffOrderScreen() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const money = useMoney();
  const formatDate = useFormatDate();
  const bottomPadding = useBottomPadding();
  const { can, user } = useStaff();
  const [reason, setReason] = useState("");
  const [requestOpen, setRequestOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [collected, setCollected] = useState(false);
  const { order, saved } = useStaffOrder(id);
  const refreshControl = useRefreshControl(() => order.refetch());

  const action = useMutation({
    mutationFn: (run: () => Promise<StaffOrder>) => run(),
    onSuccess: saved,
    onError: (error) => {
      showAlert(t("staff.actionFailed"), errorMessage(error));
      void order.refetch();
    },
  });

  if (order.data === undefined) {
    return order.error ? <ErrorState error={order.error} onRetry={() => order.refetch()} /> : <OrderDetailSkeleton />;
  }
  const data = order.data;
  const canUpdate = can("orders", "update");
  const canApprove = can("orders", "approve");
  const open = data.status !== "cancelled" && data.status !== "refunded";
  const next = data.awaitingApproval ? undefined : NEXT_STEP[data.status];
  // Cash on delivery: the courier may bring the money back with the news.
  const canCollect = next?.status === "delivered" && !data.paymentProvider && !isPaid(data) && data.amountDue > 0;
  const mine = data.assignedTo?.id === user?.id;
  const paymentKey = paymentLabel[data.paymentStatus];
  const busy = action.isPending;

  const confirm = (title: string, message: string, confirmLabel: string, run: () => Promise<StaffOrder>, destructive = true) =>
    showAlert(title, message, [
      { text: t("common.cancel"), style: "cancel" },
      { text: confirmLabel, style: destructive ? "destructive" : "default", onPress: () => action.mutate(run) },
    ]);

  const sendRefundRequest = () =>
    action.mutate(() => staffApi.orders.requestRefund(id, reason.trim()), {
      onSuccess: () => {
        setRequestOpen(false);
        setReason("");
        setSent(true);
      },
    });

  return (
    <KeyboardAvoider>
      <ScrollView
        contentContainerStyle={{ padding: screenPadding, gap: spacing.xl, paddingBottom: bottomPadding }}
        refreshControl={refreshControl}
        {...keyboardScrollProps}
      >
        <Stack.Screen options={{ title: data.orderNumber }} />

        {/* Status and the main action */}
        <View style={{ gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, borderCurve: "continuous", backgroundColor: colors.surface }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <View style={{ gap: 2 }}>
              <Text variant="caption" tone="subtle">
                {formatDate(data.createdAt, true)}
              </Text>
              <Text variant="headline">{money(data.total)}</Text>
            </View>
            <StatusBadge status={data.status} />
          </View>
          <Text variant="footnote" tone="muted">
            {t("staff.payment")}: <Text variant="footnote">{paymentKey ? t(paymentKey) : data.paymentStatus}</Text>
          </Text>
          {canUpdate && canCollect ? <Checkbox label={t("staff.moneyCollected", { amount: money(data.amountDue) })} checked={collected} onChange={setCollected} disabled={busy} /> : null}
          {canUpdate && next ? (
            <Button
              title={t(next.label)}
              icon={next.icon}
              size="lg"
              fullWidth
              loading={busy}
              onPress={() => action.mutate(() => staffApi.orders.setStatus(id, next.status, canCollect && collected ? true : undefined))}
            />
          ) : null}
        </View>

        {!canUpdate ? <InlineNotice tone="accent" message={t("staff.readOnly")} /> : null}

        {/* Over the approval limit */}
        {open && data.awaitingApproval ? (
          <View style={{ gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, borderCurve: "continuous", backgroundColor: colors.warningSoft }}>
            <Text variant="callout" style={{ color: colors.warning, fontWeight: "700" }}>
              {t("staff.awaitingApproval")}
            </Text>
            <Text variant="body">{t("staff.awaitingApprovalMessage")}</Text>
            {canApprove ? <Button title={t("staff.approveOrder")} icon="shield-checkmark-outline" loading={busy} onPress={() => action.mutate(() => staffApi.orders.approve(id))} /> : null}
          </View>
        ) : null}

        {/* Who packs it */}
        {open ? (
          <Section>
            <Row
              first
              icon="person-circle-outline"
              title={t("staff.assignedTo")}
              subtitle={data.assignedTo?.name ?? t("staff.nobody")}
              trailing={
                canUpdate && user ? (
                  <Button title={t(mine ? "staff.unassign" : "staff.assignToMe")} size="sm" variant="outline" disabled={busy} onPress={() => action.mutate(() => staffApi.orders.assign(id, mine ? null : user.id))} />
                ) : undefined
              }
            />
          </Section>
        ) : null}

        <MarkPaid order={data} canUpdate={canUpdate} onSaved={saved} onFailed={() => void order.refetch()} />

        {/* Refund request: managers decide, others see it */}
        {data.refundRequest ? (
          <View style={{ gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, borderCurve: "continuous", backgroundColor: colors.warningSoft }}>
            <Text variant="callout" style={{ color: colors.warning, fontWeight: "700" }}>
              {t("staff.refundRequestedOn", { date: formatDate(data.refundRequest.requestedAt, true) })}
            </Text>
            <Text variant="body">{data.refundRequest.reason}</Text>
            {canApprove ? (
              <View style={{ flexDirection: "row", gap: spacing.sm }}>
                <Button
                  title={t("staff.approveRefund")}
                  style={{ flex: 1 }}
                  loading={busy}
                  onPress={() => confirm(t("staff.refundTitle"), t("staff.refundMessage"), t("staff.issueRefund"), () => staffApi.orders.refund(id, data.refundRequest?.reason))}
                />
                <Button
                  title={t("staff.declineRefund")}
                  variant="outline"
                  style={{ flex: 1 }}
                  disabled={busy}
                  onPress={() => confirm(t("staff.declineTitle"), "", t("staff.declineRefund"), () => staffApi.orders.declineRefund(id), false)}
                />
              </View>
            ) : null}
          </View>
        ) : null}
        {sent && data.refundRequest ? <InlineNotice tone="accent" message={t("staff.refundRequestSent")} /> : null}

        {/* Customer */}
        <Section title={t("staff.customer")}>
          <Row first icon="person-outline" title={data.customer.name} subtitle={data.customer.email} onPress={data.customer.email ? () => void Linking.openURL(`mailto:${data.customer.email}`) : undefined} />
          {data.customer.phone || data.shippingAddress.phone ? (
            <Row
              icon="call-outline"
              title={data.customer.phone || data.shippingAddress.phone}
              onPress={() => void Linking.openURL(`tel:${data.customer.phone || data.shippingAddress.phone}`)}
            />
          ) : null}
          <Row icon="location-outline" title={t("staff.shipTo")} subtitle={formatAddress(data.shippingAddress)} />
        </Section>

        {data.customerNote ? (
          <Section title={t("staff.customerNote")}>
            <View style={{ padding: spacing.lg }}>
              <Text variant="body">{data.customerNote}</Text>
            </View>
          </Section>
        ) : null}

        {/* Items: the packing list */}
        <Section title={t("staff.items")}>
          {data.items.map((item, index) => (
            <View
              key={item.id}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.md,
                padding: spacing.lg,
                borderTopWidth: index === 0 ? 0 : 0.5,
                borderTopColor: colors.border,
              }}
            >
              <View style={{ minWidth: 36, height: 36, paddingHorizontal: spacing.xs, borderRadius: radius.sm, alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceMuted }}>
                <Text variant="headline">{item.quantity}×</Text>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="callout">{item.productName}</Text>
                {item.sku ? (
                  <Text variant="caption" tone="subtle" selectable>
                    {t("staff.sku")} {item.sku}
                  </Text>
                ) : null}
              </View>
              <Text variant="callout" style={{ fontVariant: ["tabular-nums"] }}>
                {money(item.totalPrice)}
              </Text>
            </View>
          ))}
          <View style={{ padding: spacing.lg, borderTopWidth: 0.5, borderTopColor: colors.border }}>
            <SummaryLine label={t("staff.total")} value={money(data.total)} strong={data.giftCardTotal === 0} />
            {data.giftCardTotal > 0 ? (
              <>
                <SummaryLine label={t("ui.giftCardLine")} value={`−${money(data.giftCardTotal)}`} tone="success" />
                <SummaryLine label={t("ui.amountToPay")} value={money(data.amountDue)} strong />
              </>
            ) : null}
            {data.refundedTotal > 0 ? <SummaryLine label={t("ui.refundedLine")} value={`−${money(data.refundedTotal)}`} /> : null}
          </View>
        </Section>

        <StaffParcels order={data} canUpdate={canUpdate} onSaved={saved} onFailed={() => void order.refetch()} />
        <StaffAfterSale order={data} />

        {/* History */}
        {data.timeline.length ? (
          <Section title={t("staff.history")}>
            {data.timeline
              .slice()
              .reverse()
              .map((event, index) => (
                <View key={event.id} style={{ padding: spacing.lg, gap: 2, borderTopWidth: index === 0 ? 0 : 0.5, borderTopColor: colors.border }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", gap: spacing.sm }}>
                    <StatusBadge status={event.status.toLowerCase()} />
                    <Text variant="caption" tone="subtle">
                      {formatDate(event.happenedAt, true)}
                    </Text>
                  </View>
                  {event.description ? (
                    <Text variant="subhead" tone="muted">
                      {event.description}
                    </Text>
                  ) : null}
                </View>
              ))}
          </Section>
        ) : null}

        {/* Less common actions */}
        {open && canApprove && isPaid(data) && moneyLeftToRefund(data) > 0 ? (
          <Button title={t("staff.partialRefund")} icon="cut-outline" variant="outline" disabled={busy} onPress={() => router.push({ pathname: "/staff/order/[id]/refund", params: { id } })} />
        ) : null}
        {open && canUpdate ? (
          <View style={{ gap: spacing.md }}>
            {!canApprove && !data.refundRequest ? (
              requestOpen ? (
                <View style={{ gap: spacing.sm, padding: spacing.lg, borderRadius: radius.lg, borderCurve: "continuous", backgroundColor: colors.surface }}>
                  <TextField label={t("staff.refundReasonLabel")} value={reason} onChangeText={setReason} multiline maxLength={1000} autoFocus />
                  <View style={{ flexDirection: "row", gap: spacing.sm }}>
                    <Button title={t("common.cancel")} variant="ghost" style={{ flex: 1 }} onPress={() => setRequestOpen(false)} />
                    <Button title={t("staff.sendRequest")} style={{ flex: 1 }} loading={busy} disabled={reason.trim().length < 3} onPress={sendRefundRequest} />
                  </View>
                </View>
              ) : (
                <Button title={t("staff.requestRefund")} icon="return-down-back-outline" variant="outline" onPress={() => setRequestOpen(true)} />
              )
            ) : null}
            {canApprove && !data.refundRequest ? (
              <Button
                title={t("staff.issueRefund")}
                icon="cash-outline"
                variant="outline"
                disabled={busy}
                onPress={() => confirm(t("staff.refundTitle"), t("staff.refundMessage"), t("staff.issueRefund"), () => staffApi.orders.refund(id))}
              />
            ) : null}
            {data.status !== "delivered" ? (
              <Button
                title={t("staff.actionCancel")}
                icon="close-circle-outline"
                variant="danger"
                disabled={busy}
                onPress={() => confirm(t("staff.cancelTitle"), t("staff.cancelMessage"), t("staff.actionCancel"), () => staffApi.orders.cancel(id))}
              />
            ) : null}
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoider>
  );
}
