import { router } from "expo-router";
import { useState } from "react";

import { PagedList, QueueCard } from "@/components/staff/PagedList";
import { StatusBadge } from "@/components/ui/Bits";
import { useFormatDate } from "@/hooks/useStore";
import { staffApi, staffKeys } from "@/lib/api/staff";
import { useT } from "@/lib/i18n";

const FILTERS = ["ordered", "partially_received", "received", "all"] as const;

/** What suppliers are sending, to receive into stock. Orders are written in the web panel. */
export default function PurchaseOrdersScreen() {
  const t = useT();
  const formatDate = useFormatDate();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("ordered");
  const status = filter === "all" ? undefined : filter;
  return (
    <PagedList
      module="inventory"
      queryKey={staffKeys.purchaseOrders(status)}
      fetchPage={(page) => staffApi.purchaseOrders.list({ status, page, pageSize: 20 })}
      filters={FILTERS.map((key) => ({ key, label: key === "all" ? t("staff.filterAll") : t(`staff.po_${key}`) }))}
      filter={filter}
      onFilter={setFilter}
      emptyIcon="download-outline"
      emptyTitle={t("staff.noPurchaseOrders")}
      renderItem={(item) => (
        <QueueCard
          title={item.number}
          badge={<StatusBadge status={`po_${item.status}`} />}
          lines={[
            item.supplier.name,
            [
              t("staff.receivedOf", { received: item.items.reduce((sum, line) => sum + line.receivedQuantity, 0), total: item.items.reduce((sum, line) => sum + line.quantity, 0) }),
              item.expectedAt ? t("staff.expectedOn", { date: formatDate(item.expectedAt) }) : null,
            ]
              .filter(Boolean)
              .join(" · "),
          ]}
          onPress={() => router.push({ pathname: "/staff/purchase-order/[id]", params: { id: item.id } })}
        />
      )}
    />
  );
}
