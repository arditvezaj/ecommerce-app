import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { api, queryKeys } from "@/lib/api/store";
import type { CartItemInput } from "@/lib/api/types";

const MAX_ITEMS = 100;

/**
 * Delivery methods priced for a cart and address, plus the customer's choice.
 * Until they pick one that delivers there, the cheapest available is used.
 */
export function useDelivery({ items, country, city, couponCode }: { items: CartItemInput[]; country?: string; city?: string; couponCode?: string }) {
  const [pickedId, pick] = useState<string | null>(null);
  const body = { items: items.slice(0, MAX_ITEMS), country, city, couponCode };
  const options = useQuery({
    queryKey: queryKeys.shippingOptions(body),
    queryFn: () => api.cart.shippingOptions(body),
    enabled: items.length > 0,
    placeholderData: keepPreviousData,
  });
  const available = options.data?.filter((option) => option.available) ?? [];
  const selectedId = (available.find((option) => option.id === pickedId) ?? available[0])?.id ?? null;
  return { options, selectedId, pick };
}
