import { router } from "expo-router";
import { useState } from "react";

import { PagedList, QueueCard } from "@/components/staff/PagedList";
import { StatusBadge } from "@/components/ui/Bits";
import { useFormatDate } from "@/hooks/useStore";
import { staffApi, staffKeys } from "@/lib/api/staff";
import { useT } from "@/lib/i18n";
import { useStaff } from "@/providers/StaffProvider";

const FILTERS = ["open", "mine", "waiting_customer", "closed"] as const;

/** Customers' conversations; open ones wait for the store. */
export default function StaffSupportScreen() {
  const t = useT();
  const formatDate = useFormatDate();
  const { user } = useStaff();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("open");
  const labels = { open: t("support.status_open"), mine: t("staff.filterMine"), waiting_customer: t("support.status_answered"), closed: t("support.status_closed") };
  return (
    <PagedList
      module="support"
      queryKey={staffKeys.tickets(filter)}
      fetchPage={(page) => staffApi.support.list({ ...(filter === "mine" ? { assignedToId: user?.id } : { status: filter }), page, pageSize: 20 })}
      filters={FILTERS.map((key) => ({ key, label: labels[key] }))}
      filter={filter}
      onFilter={setFilter}
      emptyIcon="chatbubbles-outline"
      emptyTitle={t("staff.noTickets")}
      renderItem={(item) => (
        <QueueCard
          title={item.subject}
          badge={<StatusBadge status={`ticket_${item.status}`} />}
          lines={[`${item.customer.name} · ${item.number}`, [formatDate(item.updatedAt, true), item.assignedToId === user?.id ? t("staff.assignedToMe") : null].filter(Boolean).join(" · ")]}
          onPress={() => router.push({ pathname: "/staff/ticket/[id]", params: { id: item.id } })}
        />
      )}
    />
  );
}
