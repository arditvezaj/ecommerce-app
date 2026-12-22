import { useQuery } from "@tanstack/react-query";
import { api, queryKeys } from "@/lib/api/store";

/** The store's terms page; `data` is null when the store has none, and then nobody is asked. */
export function useTerms(enabled = true) {
  return useQuery({ queryKey: queryKeys.page("terms"), queryFn: () => api.help.page("terms"), staleTime: 10 * 60_000, enabled });
}
