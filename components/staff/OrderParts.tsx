import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { View } from "react-native";

import { Row, Section, StatusBadge } from "@/components/ui/Bits";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { radius, spacing } from "@/constants/theme";
import { useFormatDate, useMoney } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { showAlert } from "@/lib/alert";
import { errorMessage } from "@/lib/api/client";
import { staffApi, type StaffOrder, type StaffShipment } from "@/lib/api/staff";
import { useT } from "@/lib/i18n";
import { canShip } from "@/lib/staffOrder";

type Parts = { order: StaffOrder; canUpdate: boolean; onSaved: (order: StaffOrder) => void; onFailed: () => void };

/** The order's parcels: what went out, how it went, and sending the rest. */
export function StaffParcels({ order, canUpdate, onSaved, onFailed }: Parts) {
  const t = useT();
  const { colors } = useTheme();
  const formatDate = useFormatDate();
  const update = useMutation({
    mutationFn: ({ parcel, status }: { parcel: StaffShipment; status: "delivered" | "failed" }) => staffApi.orders.updateShipment(order.id, parcel.id, { status }),
    onSuccess: onSaved,
    onError: (error) => {
      showAlert(t("staff.actionFailed"), errorMessage(error));
      onFailed();
    },
  });
  const working = (parcel: StaffShipment, status: string) => update.isPending && update.variables.parcel.id === parcel.id && update.variables.status === status;
  const track = (url: string) => WebBrowser.openBrowserAsync(url).catch((error: unknown) => showAlert(t("orders.trackFailed"), errorMessage(error)));
  const failed = (parcel: StaffShipment) =>
    showAlert(t("staff.parcelFailedTitle"), t("staff.parcelFailedMessage"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("staff.parcelFailed"), style: "destructive", onPress: () => update.mutate({ parcel, status: "failed" }) },
    ]);

  const sendable = canUpdate && canShip(order);
  if (!order.shipments.length && !sendable) return null;
  return (
    <View style={{ gap: spacing.sm }}>
      <Text variant="overline" tone="muted" style={{ paddingHorizontal: spacing.xs }}>
        {t("orders.parcels")}
      </Text>
      {order.shipments.map((parcel, index) => (
        <View key={parcel.id} style={{ gap: spacing.sm, padding: spacing.lg, borderRadius: radius.lg, borderCurve: "continuous", backgroundColor: colors.surface }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm }}>
            <Text variant="headline" style={{ flex: 1 }}>
              {parcel.carrier || t("orders.parcel", { number: index + 1 })}
            </Text>
            <StatusBadge status={parcel.status === "failed" ? "shipment_failed" : parcel.status} />
          </View>
          <Text variant="footnote" tone="muted">
            {parcel.items.map((line) => `${line.quantity} × ${order.items.find((item) => item.id === line.orderItemId)?.productName ?? ""}`).join(", ")}
          </Text>
          {parcel.trackingNumber ? (
            <Text variant="footnote" selectable>
              {parcel.trackingNumber}
            </Text>
          ) : null}
          <Text variant="caption" tone="subtle">
            {parcel.deliveredAt ? t("orders.parcelDelivered", { date: formatDate(parcel.deliveredAt, true) }) : t("orders.parcelShipped", { date: formatDate(parcel.shippedAt, true) })}
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
            {canUpdate && parcel.status === "shipped" ? (
              <>
                <Button size="sm" title={t("staff.parcelDelivered")} icon="checkmark" loading={working(parcel, "delivered")} disabled={update.isPending} onPress={() => update.mutate({ parcel, status: "delivered" })} />
                <Button size="sm" title={t("staff.parcelFailed")} variant="danger" loading={working(parcel, "failed")} disabled={update.isPending} onPress={() => failed(parcel)} />
              </>
            ) : null}
            {canUpdate && parcel.status !== "failed" ? (
              <Button size="sm" title={t("staff.editParcel")} variant="outline" disabled={update.isPending} onPress={() => router.push({ pathname: "/staff/order/[id]/ship", params: { id: order.id, parcel: parcel.id } })} />
            ) : null}
            {parcel.trackingUrl && /^https?:\/\//i.test(parcel.trackingUrl) ? <Button size="sm" title={t("orders.track")} variant="outline" onPress={() => void track(parcel.trackingUrl!)} /> : null}
          </View>
        </View>
      ))}
      {sendable ? <Button title={t("staff.addParcel")} icon="add" variant="outline" onPress={() => router.push({ pathname: "/staff/order/[id]/ship", params: { id: order.id } })} /> : null}
    </View>
  );
}

/** Cash or a bank transfer arrived. Card orders are marked by the payment provider. */
export function MarkPaid({ order, canUpdate, onSaved, onFailed }: Parts) {
  const t = useT();
  const { colors } = useTheme();
  const money = useMoney();
  const [open, setOpen] = useState(false);
  const [reference, setReference] = useState("");
  const mark = useMutation({
    mutationFn: () => staffApi.orders.markPaid(order.id, reference.trim() || undefined),
    onSuccess: (updated) => {
      setOpen(false);
      onSaved(updated);
    },
    onError: (error) => {
      showAlert(t("staff.actionFailed"), errorMessage(error));
      onFailed();
    },
  });
  const unpaid = !order.paymentProvider && ["pending", "failed"].includes(order.paymentStatus) && !["cancelled", "refunded"].includes(order.status);
  if (!canUpdate || !unpaid) return null;
  if (!open) return <Button title={t("staff.markPaid")} icon="cash-outline" variant="outline" onPress={() => setOpen(true)} />;
  return (
    <View style={{ gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, borderCurve: "continuous", backgroundColor: colors.surface }}>
      <Text variant="callout">{t("staff.markPaidMessage", { amount: money(order.amountDue) })}</Text>
      <TextField label={t("staff.paymentReference")} value={reference} onChangeText={setReference} autoCorrect={false} maxLength={200} editable={!mark.isPending} />
      <View style={{ flexDirection: "row", gap: spacing.sm }}>
        <Button title={t("common.cancel")} variant="ghost" style={{ flex: 1 }} disabled={mark.isPending} onPress={() => setOpen(false)} />
        <Button title={t("staff.markPaid")} style={{ flex: 1 }} loading={mark.isPending} onPress={() => mark.mutate()} />
      </View>
    </View>
  );
}

/** Money given back so far, and the customer's returns. */
export function StaffAfterSale({ order }: { order: StaffOrder }) {
  const t = useT();
  const money = useMoney();
  const formatDate = useFormatDate();
  return (
    <>
      {order.refunds.length ? (
        <Section title={t("orders.refunds")}>
          {order.refunds.map((refund, index) => (
            <Row
              key={refund.id}
              first={index === 0}
              icon="cash-outline"
              title={money(refund.amount)}
              subtitle={[formatDate(refund.createdAt, true), refund.creditNoteNumber, refund.reason].filter(Boolean).join(" · ")}
              value={refund.status === "failed" ? t("staff.refundFailed") : refund.status === "pending" ? t("ui.statusPending") : undefined}
            />
          ))}
        </Section>
      ) : null}
      {order.returns.length ? (
        <Section title={t("staff.returns")}>
          {order.returns.map((item, index) => (
            <Row key={item.id} first={index === 0} icon="return-down-back-outline" title={item.number} trailing={<StatusBadge status={`return_${item.status}`} />} onPress={() => router.push({ pathname: "/staff/return/[id]", params: { id: item.id } })} />
          ))}
        </Section>
      ) : null}
    </>
  );
}
