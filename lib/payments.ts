import { initPaymentSheet, initStripe, PaymentSheetError, presentPaymentSheet } from "@stripe/stripe-react-native";
import * as Linking from "expo-linking";

import type { PaymentSession } from "@/lib/api/types";

export type PaymentOutcome =
  | { status: "paid" }
  | { status: "cancelled" }
  | { status: "failed"; message?: string }
  /** This platform can't collect card payments (web). */
  | { status: "unsupported" };

/** Card payments run through the Stripe Payment Sheet, which is native only. */
export const cardPaymentsSupported = true;

/** True for payment methods the customer pays online by card (the server marks them `online`). */
export const isCardMethod = (method: { online?: boolean; provider?: string | null } | null | undefined) =>
  method?.online ?? method?.provider === "stripe";

/**
 * Shows the Stripe Payment Sheet for an order's payment session.
 * "paid" means Stripe confirmed the card; the order flips to paid once the
 * server gets Stripe's webhook, usually within a few seconds.
 */
export async function collectPayment(session: PaymentSession, merchantDisplayName: string): Promise<PaymentOutcome> {
  try {
    // The key comes with each session, so switching between test and live servers needs no rebuild.
    await initStripe({ publishableKey: session.publishableKey, urlScheme: "agmarket" });
    const customer =
      session.customerId && session.ephemeralKey
        ? { customerId: session.customerId, customerEphemeralKeySecret: session.ephemeralKey }
        : {};
    const init = await initPaymentSheet({
      merchantDisplayName,
      paymentIntentClientSecret: session.clientSecret,
      // Bank redirects (3-D Secure and similar) come back into the app here.
      returnURL: Linking.createURL("stripe-redirect"),
      ...customer,
    });
    if (init.error) return { status: "failed", message: init.error.localizedMessage ?? init.error.message };

    const result = await presentPaymentSheet();
    if (!result.error) return { status: "paid" };
    if (result.error.code === PaymentSheetError.Canceled) return { status: "cancelled" };
    return { status: "failed", message: result.error.localizedMessage ?? result.error.message };
  } catch (error) {
    return { status: "failed", message: error instanceof Error ? error.message : undefined };
  }
}
