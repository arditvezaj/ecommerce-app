import type { PaymentSession } from "@/lib/api/types";
import type { PaymentOutcome } from "./payments";

export type { PaymentOutcome } from "./payments";

/** The Stripe Payment Sheet is native only, so web hides card methods and shows a note instead. */
export const cardPaymentsSupported = false;

export const isCardMethod = (method: { online?: boolean; provider?: string | null } | null | undefined) =>
  method?.online ?? method?.provider === "stripe";

export async function collectPayment(_session: PaymentSession, _merchantDisplayName: string): Promise<PaymentOutcome> {
  return { status: "unsupported" };
}
