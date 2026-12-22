import { useQuery, useQueryClient } from "@tanstack/react-query";

import { staffApi, staffKeys, type StaffOrder } from "@/lib/api/staff";

/** One order in staff mode. Hand `saved` what the server returns, so every screen shows the new state. */
export function useStaffOrder(id: string, enabled = true) {
  const queryClient = useQueryClient();
  const order = useQuery({ queryKey: staffKeys.order(id), queryFn: () => staffApi.orders.get(id), enabled });
  const saved = (updated: StaffOrder) => {
    queryClient.setQueryData(staffKeys.order(id), updated);
    void queryClient.invalidateQueries({ queryKey: ["staff", "orders"] });
  };
  return { order, saved };
}
