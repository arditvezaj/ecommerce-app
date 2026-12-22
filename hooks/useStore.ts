import { useQuery } from "@tanstack/react-query";
import { api, queryKeys } from "@/lib/api/store";
import { currentLocale, useI18n } from "@/lib/i18n";

/** Store settings (name, currency, shipping and payment methods). */
export function useStoreConfig() {
  return useQuery({ queryKey: queryKeys.config, queryFn: api.catalog.config, staleTime: 10 * 60_000 });
}

const formatters = new Map<string, Intl.NumberFormat>();

export function formatMoney(amount: number, currency = "EUR", locale = currentLocale()) {
  const cacheKey = `${locale}|${currency}`;
  let formatter = formatters.get(cacheKey);
  if (!formatter) {
    try {
      formatter = new Intl.NumberFormat(locale, { style: "currency", currency });
    } catch {
      formatter = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" });
    }
    formatters.set(cacheKey, formatter);
  }
  return formatter.format(amount);
}

/** Formats amounts in the store currency. */
export function useMoney() {
  const { data } = useStoreConfig();
  const { locale } = useI18n();
  const currency = data?.currency ?? "EUR";
  return (amount: number) => formatMoney(amount, currency, locale);
}

export function formatDate(value: string, withTime = false, locale = currentLocale()) {
  const date = new Date(value);
  return date.toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

/** Date formatter bound to the current language; re-renders the caller when the language changes. */
export function useFormatDate() {
  const { locale } = useI18n();
  return (value: string, withTime = false) => formatDate(value, withTime, locale);
}
