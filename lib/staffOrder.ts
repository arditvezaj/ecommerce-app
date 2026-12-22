import type { StaffOrder, StaffOrderItem } from "@/lib/api/staff";

const cents = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export const isPaid = (order: StaffOrder) => order.paymentStatus === "paid" || order.paymentStatus === "partially_refunded";

export const leftToShip = (item: StaffOrderItem) => Math.max(0, item.quantity - item.shippedQuantity - item.refundedQuantity);
export const leftToRefund = (item: StaffOrderItem) => Math.max(0, item.quantity - item.refundedQuantity);
export const moneyLeftToRefund = (order: StaffOrder) => Math.max(0, cents(order.total - order.refundedTotal));

/** Parcels can go out: the order is open and approved, and card orders are paid. The server checks the same. */
export const canShip = (order: StaffOrder) =>
  !order.awaitingApproval &&
  ["pending", "processing", "shipped"].includes(order.status) &&
  (order.paymentProvider !== "stripe" || isPaid(order)) &&
  order.items.some((item) => leftToShip(item) > 0);

/**
 * What the server will give back for these items: the price less the line's discount, plus tax.
 * Older orders have no discount per line, so the order's is spread by price.
 */
export function refundEstimate(order: StaffOrder, lines: { orderItemId: string; quantity: number }[], includeShipping: boolean) {
  const spread = order.discountTotal > 0 && order.items.every((item) => !item.discountTotal);
  let sum = includeShipping ? order.shippingTotal : 0;
  for (const { orderItemId, quantity } of lines) {
    const item = order.items.find((row) => row.id === orderItemId);
    if (!item) continue;
    const discount = spread ? (order.discountTotal * item.totalPrice) / (order.subtotal || 1) : item.discountTotal;
    sum += cents(((item.totalPrice - discount) * (1 + item.taxRate / 100) * quantity) / item.quantity);
  }
  const amount = cents(sum);
  // Rounding per line may go a few cents over what is left; the server takes what is left then.
  const left = moneyLeftToRefund(order);
  return amount - left <= 0.05 ? Math.min(amount, left) : amount;
}

/** A typed amount ("12.50" or "12,50"): the number, null when empty, or "invalid". */
export function parseAmount(text: string): number | null | "invalid" {
  const value = text.trim().replace(",", ".");
  if (!value) return null;
  return /^\d+(\.\d{1,2})?$/.test(value) && Number(value) > 0 ? Number(value) : "invalid";
}
