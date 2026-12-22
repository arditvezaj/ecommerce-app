import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import { LineQuantities } from "@/components/staff/LineQuantities";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { KeyboardAvoider, keyboardScrollProps } from "@/components/ui/KeyboardAvoider";
import { EmptyState, ErrorState, InlineNotice, LoadingState } from "@/components/ui/States";
import { TextField } from "@/components/ui/TextField";
import { screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useStaffOrder } from "@/hooks/useStaffOrder";
import { useMoney } from "@/hooks/useStore";
import { showAlert } from "@/lib/alert";
import { errorMessage } from "@/lib/api/client";
import { staffApi } from "@/lib/api/staff";
import { useT } from "@/lib/i18n";
import { isPaid, leftToRefund, moneyLeftToRefund, parseAmount, refundEstimate } from "@/lib/staffOrder";
import { useStaff } from "@/providers/StaffProvider";

/** Gives back part of an order: chosen items, the shipping fee, or an amount typed by hand. */
export default function PartialRefundScreen() {
  const t = useT();
  const money = useMoney();
  const bottomPadding = useBottomPadding();
  const queryClient = useQueryClient();
  const allowed = useStaff().can("orders", "approve");
  const { id } = useLocalSearchParams<{ id: string }>();
  const { order: query, saved } = useStaffOrder(id, allowed);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [shipping, setShipping] = useState(false);
  const [restock, setRestock] = useState(true);
  const [amountText, setAmountText] = useState("");
  const [reason, setReason] = useState("");

  const order = query.data;
  const items = (order?.items ?? []).map((item) => ({ orderItemId: item.id, quantity: Math.min(quantities[item.id] ?? 0, leftToRefund(item)) })).filter((item) => item.quantity > 0);
  const typed = parseAmount(amountText);

  const refund = useMutation({
    mutationFn: () =>
      staffApi.orders.partialRefund(id, {
        items: items.length ? items : undefined,
        amount: typeof typed === "number" ? typed : undefined,
        includeShipping: shipping || undefined,
        restock: items.length ? restock : undefined,
        reason: reason.trim() || undefined,
      }),
    onSuccess: (updated) => {
      saved(updated);
      void queryClient.invalidateQueries({ queryKey: ["staff", "product"] });
      router.back();
    },
    // It may have gone through although the answer got lost: show what is left now.
    onError: () => void query.refetch(),
  });

  if (!allowed) return <EmptyState icon="lock-closed-outline" title={t("staff.noAccess")} />;
  if (!order) return query.error ? <ErrorState error={query.error} onRetry={() => query.refetch()} /> : <LoadingState />;
  const left = moneyLeftToRefund(order);
  if ((!isPaid(order) || left <= 0) && !refund.isSuccess) return <EmptyState icon="cash-outline" title={t("staff.refundLeft", { amount: money(0) })} />;

  const estimate = refundEstimate(order, items, shipping);
  const amount = typeof typed === "number" ? typed : estimate;
  const amountError = typed === "invalid" ? t("staff.invalidAmount") : amount > left ? t("staff.refundTooMuch", { amount: money(left) }) : null;
  const confirm = () =>
    showAlert(t("staff.partialRefund"), t("staff.refundConfirm", { amount: money(amount) }), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("staff.refundAmount", { amount: money(amount) }), style: "destructive", onPress: () => refund.mutate() },
    ]);

  return (
    <KeyboardAvoider>
      <ScrollView contentContainerStyle={{ padding: screenPadding, gap: spacing.xl, paddingBottom: bottomPadding }} {...keyboardScrollProps}>
        <InlineNotice tone="accent" message={t("staff.refundLeft", { amount: money(left) })} />
        <LineQuantities
          title={t("staff.refundItems")}
          lines={order.items.map((item) => ({ id: item.id, name: item.productName, sku: item.sku, detail: t("staff.leftToRefund", { count: leftToRefund(item) }), max: leftToRefund(item) }))}
          values={quantities}
          onChange={(itemId, value) => setQuantities((current) => ({ ...current, [itemId]: value }))}
          disabled={refund.isPending}
        />
        <View style={{ gap: spacing.lg }}>
          {items.length ? <Checkbox label={t("staff.restock")} checked={restock} onChange={setRestock} disabled={refund.isPending} /> : null}
          {order.shippingTotal > 0 && typeof typed !== "number" ? (
            <Checkbox label={t("staff.includeShipping", { amount: money(order.shippingTotal) })} checked={shipping} onChange={setShipping} disabled={refund.isPending} />
          ) : null}
          <TextField
            label={t("staff.otherAmount")}
            value={amountText}
            onChangeText={setAmountText}
            keyboardType="decimal-pad"
            inputMode="decimal"
            editable={!refund.isPending}
            error={amountError}
            hint={estimate > 0 ? t("staff.otherAmountHint", { amount: money(estimate) }) : undefined}
          />
          <TextField label={t("staff.refundReason")} value={reason} onChangeText={setReason} multiline maxLength={1000} editable={!refund.isPending} />
        </View>
        {refund.error ? <InlineNotice message={errorMessage(refund.error)} /> : null}
        <Button title={t("staff.refundAmount", { amount: money(amount) })} size="lg" fullWidth loading={refund.isPending} disabled={amount <= 0 || Boolean(amountError) || query.isFetching} onPress={confirm} />
      </ScrollView>
    </KeyboardAvoider>
  );
}
