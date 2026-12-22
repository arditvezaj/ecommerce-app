/**
 * A coupon the customer picked from a home-screen promotion. Checkout applies
 * it automatically. Kept in memory only: it lasts for the app session.
 */
let pending: string | null = null;

export const pendingCoupon = {
  set(code: string) {
    pending = code.trim().toUpperCase();
  },
  get(): string | null {
    return pending;
  },
  clear() {
    pending = null;
  },
};
