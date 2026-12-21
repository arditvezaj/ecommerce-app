import { Redirect, router } from "expo-router";
import { useEffect } from "react";

/**
 * Banks that redirect during card authentication (3-D Secure) send the
 * customer back to agmarket://stripe-redirect. Stripe finishes the payment
 * itself; this route only steps back to the screen the customer was on.
 */
export default function StripeRedirect() {
  const canGoBack = router.canGoBack();
  useEffect(() => {
    if (canGoBack) router.back();
  }, [canGoBack]);
  return canGoBack ? null : <Redirect href="/" />;
}
