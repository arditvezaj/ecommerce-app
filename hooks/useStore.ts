import { useQuery } from "@tanstack/react-query";
import { api, queryKeys } from "@/lib/api/store";

/** Store settings (name, currency, shipping and payment methods). */
export function useStoreConfig() {
  return useQuery({ queryKey: queryKeys.config, queryFn: api.catalog.config, staleTime: 10 * 60_000 });
}

const formatters = new Map<string, Intl.NumberFormat>();

export function formatMoney(amount: number, currency = "USD") {
  let formatter = formatters.get(currency);
  if (!formatter) {
    try {
      formatter = new Intl.NumberFormat(undefined, { style: "currency", currency });
    } catch {
      formatter = new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" });
    }
    formatters.set(currency, formatter);
  }
  return formatter.format(amount);
}

/** Formats amounts in the store currency. */
export function useMoney() {
  const { data } = useStoreConfig();
  const currency = data?.currency ?? "USD";
  return (amount: number) => formatMoney(amount, currency);
}

export function formatDate(value: string, withTime = false) {
  const date = new Date(value);
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}
