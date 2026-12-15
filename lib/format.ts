import type { Address, OrderAddress } from "@/lib/api/types";

type AddressLike = Partial<Pick<Address, "line1" | "line2" | "city" | "region" | "postalCode" | "country">> | OrderAddress;

/** One-line postal address. */
export function formatAddress(address: AddressLike) {
  return [address.line1, address.line2, [address.postalCode, address.city].filter(Boolean).join(" "), address.region, address.country]
    .filter(Boolean)
    .join(", ");
}
