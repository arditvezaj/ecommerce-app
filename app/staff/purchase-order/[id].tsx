import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import { LineQuantities } from "@/components/staff/LineQuantities";
import { Scanner } from "@/components/staff/Scanner";
import { StatusBadge } from "@/components/ui/Bits";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { KeyboardAvoider, keyboardScrollProps } from "@/components/ui/KeyboardAvoider";
import { OrderDetailSkeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState, InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useRefreshControl } from "@/hooks/useRefreshControl";
import { useFormatDate } from "@/hooks/useStore";
import { errorMessage } from "@/lib/api/client";
import { staffApi, staffKeys } from "@/lib/api/staff";
import { useT } from "@/lib/i18n";
import { scanError, scanLine } from "@/lib/matchLine";
import { useStaff } from "@/providers/StaffProvider";

/** Unpacking a supplier's delivery: every scan counts one unit, then all of it goes into stock at once. */
export default function PurchaseOrderScreen() {
  const t = useT();
  const formatDate = useFormatDate();
  const bottomPadding = useBottomPadding();
  const queryClient = useQueryClient();
  const { can } = useStaff();
  const allowed = can("inventory", "view");
  const { id } = useLocalSearchParams<{ id: string }>();
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [updateCosts, setUpdateCosts] = useState(false);
  const [last, setLast] = useState<string | null>(null);

  const query = useQuery({ queryKey: staffKeys.purchaseOrder(id), queryFn: () => staffApi.purchaseOrders.get(id), enabled: allowed });
  const refreshControl = useRefreshControl(() => query.refetch());
  const lines = (query.data?.items ?? []).map((item) => ({ ...item, open: Math.max(0, item.quantity - item.receivedQuantity) }));
  const items = lines.map((line) => ({ itemId: line.id, quantity: Math.min(quantities[line.id] ?? 0, line.open) })).filter((line) => line.quantity > 0);
  const total = items.reduce((sum, line) => sum + line.quantity, 0);

  const receive = useMutation({
    mutationFn: () => staffApi.purchaseOrders.receive(id, { items, updateCostPrices: updateCosts || undefined }),
    onSuccess: (updated) => {
      setQuantities({});
      setLast(null);
      queryClient.setQueryData(staffKeys.purchaseOrder(id), updated);
      void queryClient.invalidateQueries({ queryKey: ["staff", "purchaseOrders"] });
      void queryClient.invalidateQueries({ queryKey: ["staff", "product"] });
    },
    // A colleague may have received the same units; what is still open limits the steppers again.
    onError: () => void query.refetch(),
  });

  if (!allowed) return <EmptyState icon="lock-closed-outline" title={t("staff.noAccess")} />;
  if (query.data === undefined) return query.error ? <ErrorState error={query.error} onRetry={() => query.refetch()} /> : <OrderDetailSkeleton />;
  const data = query.data;
  const canUpdate = can("inventory", "update");
  const open = canUpdate && (data.status === "ordered" || data.status === "partially_received");

  const onCode = async (code: string) => {
    const line = await scanLine(code, lines);
    const counted = Math.min(quantities[line.id] ?? 0, line.open);
    if (counted >= line.open) throw scanError(t("staff.allArrived", { name: line.name }));
    setQuantities((current) => ({ ...current, [line.id]: counted + 1 }));
    setLast(t("staff.scanned", { name: line.name, count: counted + 1 }));
  };

  return (
    <KeyboardAvoider>
      <Stack.Screen options={{ title: data.number }} />
      <ScrollView contentContainerStyle={{ padding: screenPadding, gap: spacing.xl, paddingBottom: bottomPadding }} refreshControl={refreshControl} {...keyboardScrollProps}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="headline">{data.supplier.name}</Text>
            {data.expectedAt ? (
              <Text variant="footnote" tone="muted">
                {t("staff.expectedOn", { date: formatDate(data.expectedAt) })}
              </Text>
            ) : null}
          </View>
          <StatusBadge status={`po_${data.status}`} />
        </View>
        {data.notes ? <Text tone="muted">{data.notes}</Text> : null}

        {open ? <Scanner compact repeatAfter={1200} hint={last ?? t("staff.scanToReceive")} onCode={onCode} /> : null}

        <LineQuantities
          title={t("staff.items")}
          lines={lines.map((line) => ({ id: line.id, name: line.name, sku: line.sku, detail: t("staff.receivedOf", { received: line.receivedQuantity, total: line.quantity }), max: open ? line.open : 0 }))}
          values={quantities}
          onChange={(lineId, value) => setQuantities((current) => ({ ...current, [lineId]: value }))}
          disabled={receive.isPending}
        />

        {open ? (
          <View style={{ gap: spacing.lg }}>
            <Button title={t("staff.receiveAll")} icon="checkmark-done-outline" variant="outline" disabled={receive.isPending} onPress={() => setQuantities(Object.fromEntries(lines.map((line) => [line.id, line.open])))} />
            <Checkbox label={t("staff.updateCosts")} checked={updateCosts} onChange={setUpdateCosts} disabled={receive.isPending} />
            {receive.error ? <InlineNotice message={errorMessage(receive.error)} /> : null}
            <Button title={t.plural("staff.receive", total)} icon="download-outline" size="lg" fullWidth loading={receive.isPending} disabled={!total} onPress={() => receive.mutate()} />
          </View>
        ) : null}
        {!canUpdate ? <InlineNotice tone="accent" message={t("staff.cannotChange")} /> : null}
      </ScrollView>
    </KeyboardAvoider>
  );
}
