import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Linking, ScrollView, View } from "react-native";

import { Row, Section, StatusBadge } from "@/components/ui/Bits";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { KeyboardAvoider, keyboardScrollProps } from "@/components/ui/KeyboardAvoider";
import { PhotoGrid } from "@/components/ui/Photos";
import { OrderDetailSkeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState, InlineNotice } from "@/components/ui/States";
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
import { staffApi, staffKeys, type StaffReturn } from "@/lib/api/staff";
import { useT } from "@/lib/i18n";
import { moneyLeftToRefund, parseAmount, refundEstimate } from "@/lib/staffOrder";
import { useStaff } from "@/providers/StaffProvider";

/** One return: decide, take the goods back, then refund. Each step shows only to who may do it. */
export default function StaffReturnScreen() {
  const t = useT();
  const { colors } = useTheme();
  const money = useMoney();
  const formatDate = useFormatDate();
  const bottomPadding = useBottomPadding();
  const queryClient = useQueryClient();
  const { can } = useStaff();
  const allowed = can("orders", "view");
  const canUpdate = can("orders", "update");
  const canApprove = can("orders", "approve");
  const { id } = useLocalSearchParams<{ id: string }>();
  const [note, setNote] = useState("");
  const [restock, setRestock] = useState(true);
  const [shipping, setShipping] = useState(false);
  const [amountText, setAmountText] = useState("");

  const query = useQuery({ queryKey: staffKeys.return(id), queryFn: () => staffApi.returns.get(id), enabled: allowed });
  // Only to work out what the refund comes to.
  const refundable = canApprove && query.data?.status === "received";
  const { order } = useStaffOrder(query.data?.order.id ?? "", refundable);
  const refreshControl = useRefreshControl(() => query.refetch());

  const action = useMutation({
    mutationFn: ({ run }: { name: string; run: () => Promise<StaffReturn> }) => run(),
    onSuccess: (updated) => {
      queryClient.setQueryData(staffKeys.return(id), updated);
      void queryClient.invalidateQueries({ queryKey: ["staff", "returns"] });
      void queryClient.invalidateQueries({ queryKey: ["staff", "orders"] });
      void queryClient.invalidateQueries({ queryKey: staffKeys.order(updated.order.id) });
    },
    onError: (error) => {
      showAlert(t("staff.actionFailed"), errorMessage(error));
      void query.refetch();
    },
  });

  if (!allowed) return <EmptyState icon="lock-closed-outline" title={t("staff.noAccess")} />;
  if (query.data === undefined) return query.error ? <ErrorState error={query.error} onRetry={() => query.refetch()} /> : <OrderDetailSkeleton />;
  const data = query.data;
  const busy = action.isPending;
  const button = (name: string) => ({ loading: busy && action.variables.name === name, disabled: busy });

  const typed = parseAmount(amountText);
  const estimate = order.data ? refundEstimate(order.data, data.items, shipping) : null;
  const left = order.data ? moneyLeftToRefund(order.data) : null;
  const amount = typeof typed === "number" ? typed : estimate;
  const amountError = typed === "invalid" ? t("staff.invalidAmount") : amount !== null && left !== null && amount > left ? t("staff.refundTooMuch", { amount: money(left) }) : null;

  const reject = () =>
    showAlert(t("staff.rejectReturnTitle"), undefined, [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("staff.rejectReturn"), style: "destructive", onPress: () => action.mutate({ name: "reject", run: () => staffApi.returns.reject(id, note.trim() || undefined) }) },
    ]);
  const refund = () =>
    showAlert(t("staff.refundReturn"), amount === null ? t("staff.refundReturnMessage") : t("staff.refundConfirm", { amount: money(amount) }), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("staff.refundReturn"),
        style: "destructive",
        onPress: () => action.mutate({ name: "refund", run: () => staffApi.returns.refund(id, { amount: typeof typed === "number" ? typed : undefined, includeShipping: shipping || undefined }) }),
      },
    ]);
  const card = { gap: spacing.lg, padding: spacing.lg, borderRadius: radius.lg, borderCurve: "continuous", backgroundColor: colors.surface } as const;

  return (
    <KeyboardAvoider>
      <Stack.Screen options={{ title: data.number }} />
      <ScrollView contentContainerStyle={{ padding: screenPadding, gap: spacing.xl, paddingBottom: bottomPadding }} refreshControl={refreshControl} {...keyboardScrollProps}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm }}>
          <Text variant="subhead" tone="muted" style={{ flex: 1 }}>
            {t("returns.requestedOn", { date: formatDate(data.createdAt, true) })}
          </Text>
          <StatusBadge status={`return_${data.status}`} />
        </View>

        <Section title={t("staff.customer")}>
          <Row first icon="person-outline" title={data.customerName} subtitle={data.customerEmail} onPress={data.customerEmail ? () => void Linking.openURL(`mailto:${data.customerEmail}`) : undefined} />
          <Row icon="receipt-outline" title={data.order.number} value={money(data.order.grandTotal)} onPress={() => router.push({ pathname: "/staff/order/[id]", params: { id: data.order.id } })} />
        </Section>

        <Section title={t("returns.items")}>
          {data.items.map((item, index) => (
            <Row key={item.orderItemId} first={index === 0} title={item.name} subtitle={item.sku} value={`${item.quantity}×`} />
          ))}
        </Section>

        <Section title={t("returns.reason")}>
          <View style={{ gap: spacing.md, padding: spacing.lg }}>
            <Text variant="callout">{t(`returns.reason_${data.reason}`)}</Text>
            {data.comment ? <Text selectable>{data.comment}</Text> : null}
            <PhotoGrid urls={data.photos} />
          </View>
        </Section>

        {data.staffNote ? (
          <Section title={t("returns.storeAnswer")}>
            <Text style={{ padding: spacing.lg }}>{data.staffNote}</Text>
          </Section>
        ) : null}

        {data.refunds.length ? (
          <Section title={t("orders.refunds")}>
            {data.refunds.map((item, index) => (
              <Row key={item.id} first={index === 0} icon="cash-outline" title={money(item.amount)} value={item.status.toLowerCase() === "failed" ? t("staff.refundFailed") : undefined} />
            ))}
          </Section>
        ) : null}

        {data.status === "requested" && canApprove ? (
          <View style={card}>
            <TextField label={t("staff.noteToCustomer")} hint={t("staff.noteToCustomerHint")} value={note} onChangeText={setNote} multiline maxLength={1000} editable={!busy} />
            <Button title={t("staff.approveReturn")} icon="checkmark" {...button("approve")} onPress={() => action.mutate({ name: "approve", run: () => staffApi.returns.approve(id, note.trim() || undefined) })} />
            <Button title={t("staff.rejectReturn")} variant="danger" {...button("reject")} onPress={reject} />
          </View>
        ) : null}

        {data.status === "approved" && canUpdate ? (
          <View style={card}>
            <Checkbox label={t("staff.restock")} checked={restock} onChange={setRestock} disabled={busy} />
            <Button title={t("staff.receiveReturn")} icon="download-outline" {...button("receive")} onPress={() => action.mutate({ name: "receive", run: () => staffApi.returns.receive(id, restock) })} />
          </View>
        ) : null}

        {refundable ? (
          <View style={card}>
            {order.data && order.data.shippingTotal > 0 && typeof typed !== "number" ? (
              <Checkbox label={t("staff.includeShipping", { amount: money(order.data.shippingTotal) })} checked={shipping} onChange={setShipping} disabled={busy} />
            ) : null}
            <TextField
              label={t("staff.otherAmount")}
              hint={estimate === null ? t("staff.calculatedHint") : t("staff.otherAmountHint", { amount: money(estimate) })}
              value={amountText}
              onChangeText={setAmountText}
              keyboardType="decimal-pad"
              inputMode="decimal"
              editable={!busy}
              error={amountError}
            />
            {order.error ? <InlineNotice message={errorMessage(order.error)} actionLabel={t("common.retry")} onPress={() => void order.refetch()} /> : null}
            <Button title={amount === null ? t("staff.refundReturn") : t("staff.refundAmount", { amount: money(amount) })} icon="cash-outline" loading={busy} disabled={Boolean(amountError) || order.isPending} onPress={refund} />
          </View>
        ) : null}

        {!canUpdate ? <InlineNotice tone="accent" message={t("staff.cannotChange")} /> : null}
      </ScrollView>
    </KeyboardAvoider>
  );
}
