import { router } from "expo-router";

import type { Order, PaymentSession } from "@/lib/api/types";
import { collectPayment, type PaymentOutcome } from "@/lib/payments";

/**
 * After an order is created: collect the card payment if the method is paid
 * online and a gift card didn't cover everything, then open the order with its "thank you" banner. A declined or
 * dismissed payment still leaves a valid, unpaid order; the order screen
 * offers "Pay now".
 */
export async function payAndOpenOrder({
  order,
  payment,
  storeName,
  guest,
}: {
  order: Order;
  payment?: PaymentSession | null;
  storeName: string;
  guest?: boolean;
}) {
  let outcome: PaymentOutcome["status"] | undefined;
  if (payment && order.amountDue > 0) outcome = (await collectPayment(payment, storeName)).status;
  router.dismissAll();
  router.push({
    pathname: "/orders/[id]",
    params: { id: order.id, placed: "1", ...(outcome ? { payment: outcome } : {}), ...(guest ? { guest: "1" } : {}) },
  });
}
