import { useQuery } from "@tanstack/react-query";
import { FlatList } from "react-native";

import { StaffOrderCard } from "@/components/staff/OrderCard";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { screenPadding, spacing } from "@/constants/theme";
import { useRefreshControl } from "@/hooks/useRefreshControl";
import { staffApi, staffKeys } from "@/lib/api/staff";
import { useT } from "@/lib/i18n";

const QUERY = { refundRequested: true };

/** Managers: refund requests from the team, waiting for a decision. */
export default function StaffApprovalsScreen() {
  const t = useT();
  const requests = useQuery({
    queryKey: staffKeys.orders(QUERY),
    queryFn: () => staffApi.orders.list(QUERY),
    refetchInterval: 60_000,
  });
  const refreshControl = useRefreshControl(() => requests.refetch());

  if (requests.data === undefined) {
    return requests.error ? <ErrorState error={requests.error} onRetry={() => requests.refetch()} /> : <ListSkeleton variant="staffOrder" count={4} />;
  }
  return (
    <FlatList
      data={requests.data.data}
      keyExtractor={(order) => order.id}
      renderItem={({ item }) => <StaffOrderCard order={item} showReason />}
      contentContainerStyle={{ padding: screenPadding, gap: spacing.md, flexGrow: 1 }}
      refreshControl={refreshControl}
      ListEmptyComponent={<EmptyState icon="checkmark-done-outline" title={t("staff.approvalsEmptyTitle")} message={t("staff.approvalsEmptyMessage")} />}
    />
  );
}
