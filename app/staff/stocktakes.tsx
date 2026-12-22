import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";

import { PagedList, QueueCard } from "@/components/staff/PagedList";
import { Row, Section, StatusBadge } from "@/components/ui/Bits";
import { Button } from "@/components/ui/Button";
import { InlineNotice, LoadingState } from "@/components/ui/States";
import { useFormatDate } from "@/hooks/useStore";
import { showAlert } from "@/lib/alert";
import { errorMessage } from "@/lib/api/client";
import { staffApi, staffKeys } from "@/lib/api/staff";
import { useT } from "@/lib/i18n";
import { useStaff } from "@/providers/StaffProvider";

/** Stock counts, newest first, and starting a new one for a warehouse. */
export default function StocktakesScreen() {
  const t = useT();
  const formatDate = useFormatDate();
  const queryClient = useQueryClient();
  const { can } = useStaff();
  const [choosing, setChoosing] = useState(false);
  const warehouses = useQuery({ queryKey: staffKeys.warehouses, queryFn: staffApi.warehouses, enabled: can("inventory", "view") });
  const warehouseName = (id: string) => warehouses.data?.find((item) => item.id === id)?.name;

  const start = useMutation({
    mutationFn: staffApi.stocktakes.start,
    onSuccess: (created) => {
      queryClient.setQueryData(staffKeys.stocktake(created.id), created);
      void queryClient.invalidateQueries({ queryKey: staffKeys.stocktakes });
      setChoosing(false);
      router.push({ pathname: "/staff/stocktake/[id]", params: { id: created.id } });
    },
    onError: (error) => showAlert(t("staff.startCount"), errorMessage(error)),
  });

  const header = !can("inventory", "update") ? undefined : !choosing ? (
    <Button title={t("staff.startCount")} icon="add" variant="outline" onPress={() => setChoosing(true)} />
  ) : warehouses.data ? (
    <Section title={t("staff.chooseWarehouse")}>
      {warehouses.data
        .filter((item) => item.active)
        .map((item, index) => (
          <Row key={item.id} first={index === 0} icon="business-outline" title={item.name} subtitle={item.code} onPress={start.isPending ? undefined : () => start.mutate(item.id)} />
        ))}
      <Row title={t("common.cancel")} onPress={start.isPending ? undefined : () => setChoosing(false)} />
    </Section>
  ) : warehouses.error ? (
    <InlineNotice message={errorMessage(warehouses.error)} actionLabel={t("common.retry")} onPress={() => void warehouses.refetch()} />
  ) : (
    <LoadingState />
  );

  return (
    <PagedList
      module="inventory"
      queryKey={staffKeys.stocktakes}
      fetchPage={(page) => staffApi.stocktakes.list({ page, pageSize: 20 })}
      header={header}
      emptyIcon="clipboard-outline"
      emptyTitle={t("staff.noStocktakes")}
      renderItem={(item) => (
        <QueueCard
          title={item.number}
          badge={<StatusBadge status={`count_${item.status}`} />}
          lines={[[warehouseName(item.warehouseId), t("staff.countItems", { count: item._count.items })].filter(Boolean).join(" · "), formatDate(item.createdAt, true)]}
          onPress={() => router.push({ pathname: "/staff/stocktake/[id]", params: { id: item.id } })}
        />
      )}
    />
  );
}
