import { router } from "expo-router";
import { useState } from "react";

import { PagedList, QueueCard } from "@/components/staff/PagedList";
import { StatusBadge } from "@/components/ui/Bits";
import { useFormatDate } from "@/hooks/useStore";
import { staffApi, staffKeys } from "@/lib/api/staff";
import type { ReturnStatus } from "@/lib/api/types";
import { useT } from "@/lib/i18n";

const FILTERS = ["requested", "approved", "received", "all"] as const;

/** Returns by what has to happen next: decide, wait for the goods, refund. */
export default function StaffReturnsScreen() {
  const t = useT();
  const formatDate = useFormatDate();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("requested");
  const status: ReturnStatus | undefined = filter === "all" ? undefined : filter;
  const labels = { requested: t("ui.statusReturnRequested"), approved: t("ui.statusReturnApproved"), received: t("ui.statusReturnReceived"), all: t("staff.filterAll") };
  return (
    <PagedList
      module="orders"
      queryKey={staffKeys.returns(status)}
      fetchPage={(page) => staffApi.returns.list({ status, page, pageSize: 20 })}
      filters={FILTERS.map((key) => ({ key, label: labels[key] }))}
      filter={filter}
      onFilter={setFilter}
      emptyIcon="return-down-back-outline"
      emptyTitle={t("staff.noReturns")}
      renderItem={(item) => (
        <QueueCard
          title={item.number}
          badge={<StatusBadge status={`return_${item.status}`} />}
          lines={[`${item.customerName} · ${item.order.number}`, item.items.map((line) => `${line.quantity} × ${line.name}`).join(", "), formatDate(item.createdAt, true)]}
          onPress={() => router.push({ pathname: "/staff/return/[id]", params: { id: item.id } })}
        />
      )}
    />
  );
}
