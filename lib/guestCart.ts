import { useSyncExternalStore } from "react";
import { storage } from "@/lib/storage";
import type { CartItemInput } from "@/lib/api/types";

/**
 * Cart kept on the device while signed out. Only ids and quantities are
 * stored; names and prices are always read fresh from the catalog. After
 * sign-in the lines are merged into the server cart and this is cleared.
 */
export interface GuestLine {
  productId: string;
  variantId: string | null;
  quantity: number;
}

const KEY = "store.guestCart";
const MAX_QUANTITY = 99;
let lines: GuestLine[] = [];
let loaded = false;
const listeners = new Set<() => void>();

const keyOf = (productId: string, variantId: string | null) => `${productId}:${variantId ?? ""}`;

function emit(next: GuestLine[]) {
  lines = next;
  listeners.forEach((listener) => listener());
  void storage.set(KEY, JSON.stringify(next));
}

export const guestCart = {
  async load() {
    if (loaded) return lines;
    loaded = true;
    const raw = await storage.get(KEY);
    if (raw) {
      try {
        lines = JSON.parse(raw) as GuestLine[];
        listeners.forEach((listener) => listener());
      } catch {
        lines = [];
      }
    }
    return lines;
  },
  lines: () => lines,
  lineId: keyOf,
  add(productId: string, variantId: string | null, quantity: number) {
    const id = keyOf(productId, variantId);
    const existing = lines.find((line) => keyOf(line.productId, line.variantId) === id);
    emit(
      existing
        ? lines.map((line) =>
            line === existing ? { ...line, quantity: Math.min(line.quantity + quantity, MAX_QUANTITY) } : line,
          )
        : [...lines, { productId, variantId, quantity: Math.min(quantity, MAX_QUANTITY) }],
    );
  },
  update(lineId: string, quantity: number) {
    emit(lines.map((line) => (keyOf(line.productId, line.variantId) === lineId ? { ...line, quantity } : line)));
  },
  remove(lineId: string) {
    emit(lines.filter((line) => keyOf(line.productId, line.variantId) !== lineId));
  },
  clear() {
    emit([]);
  },
  toMergeItems(): CartItemInput[] {
    return lines.map((line) => ({
      productId: line.productId,
      variantId: line.variantId ?? undefined,
      quantity: line.quantity,
    }));
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

export function useGuestLines() {
  return useSyncExternalStore(guestCart.subscribe, guestCart.lines, guestCart.lines);
}
