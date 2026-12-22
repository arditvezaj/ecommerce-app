import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { FlatList, View } from "react-native";

import { StaffOrderCard } from "@/components/staff/OrderCard";
import { Chip } from "@/components/ui/Bits";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useRefreshControl } from "@/hooks/useRefreshControl";
import { staffApi, staffKeys } from "@/lib/api/staff";
import { useT } from "@/lib/i18n";
import { useStaff } from "@/providers/StaffProvider";

/** Managers: large orders and the team's refund requests, waiting for a decision. */
export default function StaffApprovalsScreen() {
  const t = useT();
  const allowed = useStaff().can("orders", "approve");
  const bottomPadding = useBottomPadding();
  const params = useLocalSearchParams<{ show?: "orders" | "refunds" }>();
  const [show, setShow] = useState(params.show ?? "refunds");
  const refunds = show === "refunds";
  const query = refunds ? { refundRequested: true } : { awaitingApproval: true };
  const requests = useQuery({ queryKey: staffKeys.orders(query), queryFn: () => staffApi.orders.list(query), enabled: allowed, refetchInterval: 60_000 });
  const refreshControl = useRefreshControl(() => requests.refetch());

  if (!allowed) return <EmptyState icon="lock-closed-outline" title={t("staff.noAccess")} />;
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, paddingHorizontal: screenPadding, paddingVertical: spacing.sm }}>
        <Chip label={t("staff.toApprove")} selected={!refunds} onPress={() => setShow("orders")} />
        <Chip label={t("staff.refundRequests")} selected={refunds} onPress={() => setShow("refunds")} />
      </View>
      {requests.data === undefined ? (
        requests.error ? (
          <ErrorState error={requests.error} onRetry={() => requests.refetch()} />
        ) : (
          <ListSkeleton variant="staffOrder" count={4} />
        )
      ) : (
        <FlatList
          data={requests.data.data}
          keyExtractor={(order) => order.id}
          renderItem={({ item }) => <StaffOrderCard order={item} showReason={refunds} />}
          contentContainerStyle={{ padding: screenPadding, paddingTop: spacing.sm, gap: spacing.md, flexGrow: 1, paddingBottom: bottomPadding }}
          refreshControl={refreshControl}
          ListEmptyComponent={
            <EmptyState
              icon="checkmark-done-outline"
              title={refunds ? t("staff.approvalsEmptyTitle") : t("staff.toApproveEmpty")}
              message={refunds ? t("staff.approvalsEmptyMessage") : t("staff.toApproveEmptyMessage")}
            />
          }
        />
      )}
    </View>
  );
}
