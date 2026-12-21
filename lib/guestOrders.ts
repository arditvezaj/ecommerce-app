import { useSyncExternalStore } from "react";
import { storage } from "@/lib/storage";

/**
 * Orders placed as a guest on this device. The access token is the only way
 * to see a guest order again, so it's kept in secure storage. Once the guest
 * creates an account (or signs in) with the same email, the server moves the
 * orders into their order history and they're dropped from here.
 */
export interface GuestOrderRef {
  id: string;
  orderNumber: string;
  email: string;
  accessToken: string;
  total: number;
  createdAt: string;
}

const KEY = "store.guestOrders";
/** SecureStore values should stay small (about 2 KB), so keep only the latest few. */
const MAX_ORDERS = 8;
let orders: GuestOrderRef[] = [];
let loaded = false;
const listeners = new Set<() => void>();

function emit(next: GuestOrderRef[]) {
  orders = next;
  listeners.forEach((listener) => listener());
  void storage.set(KEY, JSON.stringify(next));
}

export const guestOrders = {
  async load() {
    if (loaded) return orders;
    loaded = true;
    const raw = await storage.get(KEY);
    if (raw) {
      try {
        orders = JSON.parse(raw) as GuestOrderRef[];
        listeners.forEach((listener) => listener());
      } catch {
        orders = [];
      }
    }
    return orders;
  },
  list: () => orders,
  get: (id: string) => orders.find((order) => order.id === id),
  add(order: GuestOrderRef) {
    emit([order, ...orders.filter((existing) => existing.id !== order.id)].slice(0, MAX_ORDERS));
  },
  remove(id: string) {
    emit(orders.filter((order) => order.id !== id));
  },
  /** After sign-in: the server has attached this email's guest orders to the account. */
  forgetEmail(email: string) {
    const normalized = email.trim().toLowerCase();
    const next = orders.filter((order) => order.email.trim().toLowerCase() !== normalized);
    if (next.length !== orders.length) emit(next);
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

export function useGuestOrders() {
  return useSyncExternalStore(guestOrders.subscribe, guestOrders.list, guestOrders.list);
}
