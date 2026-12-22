import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { ScrollView } from "react-native";

import { CountBadge, Row, Section } from "@/components/ui/Bits";
import { EmptyState } from "@/components/ui/States";
import { screenPadding, spacing } from "@/constants/theme";
import { useRefreshControl } from "@/hooks/useRefreshControl";
import { staffApi, staffKeys } from "@/lib/api/staff";
import { useT } from "@/lib/i18n";
import { useStaff } from "@/providers/StaffProvider";

const EVERY_MINUTE = 60_000;

/** The work besides packing orders, with how much is waiting. Shows only what the role may open. */
export default function StaffTasksScreen() {
  const t = useT();
  const { can } = useStaff();
  const approve = can("orders", "approve");
  const orders = can("orders", "view");
  const support = can("support", "view");
  const inventory = can("inventory", "view");

  const refundQuery = { refundRequested: true, pageSize: 1 };
  const approvalQuery = { awaitingApproval: true, pageSize: 1 };
  const refunds = useQuery({ queryKey: staffKeys.orders(refundQuery), queryFn: () => staffApi.orders.list(refundQuery), enabled: approve, refetchInterval: EVERY_MINUTE });
  const approvals = useQuery({ queryKey: staffKeys.orders(approvalQuery), queryFn: () => staffApi.orders.list(approvalQuery), enabled: approve, refetchInterval: EVERY_MINUTE });
  const returns = useQuery({ queryKey: [...staffKeys.returns("requested"), "count"], queryFn: () => staffApi.returns.list({ status: "requested", pageSize: 1 }), enabled: orders, refetchInterval: EVERY_MINUTE });
  const tickets = useQuery({ queryKey: [...staffKeys.tickets("open"), "count"], queryFn: () => staffApi.support.list({ status: "open", pageSize: 1 }), enabled: support, refetchInterval: EVERY_MINUTE });
  const refreshControl = useRefreshControl(() =>
    Promise.all([approve ? refunds.refetch() : null, approve ? approvals.refetch() : null, orders ? returns.refetch() : null, support ? tickets.refetch() : null]),
  );
  const badge = (query: { data?: { meta: { totalItems: number } } }) => <CountBadge count={query.data?.meta.totalItems ?? 0} />;

  if (!orders && !support && !inventory) return <EmptyState icon="checkmark-done-outline" title={t("staff.noTasks")} />;
  return (
    <ScrollView contentContainerStyle={{ padding: screenPadding, gap: spacing.xl }} refreshControl={refreshControl}>
      {orders ? (
        <Section title={t("staff.sectionOrders")}>
          {approve ? (
            <>
              <Row first icon="shield-checkmark-outline" title={t("staff.toApprove")} trailing={badge(approvals)} onPress={() => router.push({ pathname: "/staff/approvals", params: { show: "orders" } })} />
              <Row icon="cash-outline" title={t("staff.refundRequests")} trailing={badge(refunds)} onPress={() => router.push({ pathname: "/staff/approvals", params: { show: "refunds" } })} />
            </>
          ) : null}
          <Row first={!approve} icon="return-down-back-outline" title={t("staff.returns")} trailing={badge(returns)} onPress={() => router.push("/staff/returns")} />
        </Section>
      ) : null}
      {support ? (
        <Section title={t("staff.sectionCustomers")}>
          <Row first icon="chatbubbles-outline" title={t("staff.support")} trailing={badge(tickets)} onPress={() => router.push("/staff/support")} />
        </Section>
      ) : null}
      {inventory ? (
        <Section title={t("staff.sectionStock")}>
          <Row first icon="download-outline" title={t("staff.purchaseOrders")} onPress={() => router.push("/staff/purchase-orders")} />
          <Row icon="clipboard-outline" title={t("staff.stocktakes")} onPress={() => router.push("/staff/stocktakes")} />
        </Section>
      ) : null}
    </ScrollView>
  );
}
