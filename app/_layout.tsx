import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as Notifications from "expo-notifications";
import { DarkTheme, DefaultTheme, router, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { getFocusedRouteNameFromRoute } from "expo-router/react-navigation";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef } from "react";
import { Platform } from "react-native";
import "react-native-reanimated";

import { TermsGate } from "@/components/TermsGate";
import { useTheme } from "@/hooks/useTheme";
import { ApiError } from "@/lib/api/client";
import { appearance } from "@/lib/appearance";
import { I18nProvider, useT } from "@/lib/i18n";
import { pushTarget } from "@/lib/push";
import { AuthProvider, useAuth } from "@/providers/AuthProvider";
import { CartProvider } from "@/providers/CartProvider";
import { StaffProvider, useStaff } from "@/providers/StaffProvider";

void SplashScreen.preventAutoHideAsync();
// Show pushes as a banner while the app is open too; without a handler iOS drops them silently.
if (Platform.OS !== "web") {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}
// Restore the saved Light/Dark choice while the splash screen is still up.
void appearance.load();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      // Don't retry client errors (404, validation); do retry flaky networks.
      retry: (count, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && count < 2,
    },
  },
});

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <AuthProvider>
          <StaffProvider>
            <CartProvider>
              <Navigation />
            </CartProvider>
          </StaffProvider>
        </AuthProvider>
      </I18nProvider>
    </QueryClientProvider>
  );
}

function Navigation() {
  const { colors, scheme } = useTheme();
  const { status } = useAuth();
  const { status: staffStatus } = useStaff();
  const t = useT();
  const loading = status === "loading" || staffStatus === "loading";
  // A signed-in manager, worker or intern is locked into staff mode: no shop, no shopper sign-in.
  const staffSignedIn = staffStatus === "signedIn";

  // Keep the splash up until both stored sessions have been checked, so the
  // account screen never flashes "signed out" and staff never glimpse the shop on launch.
  useEffect(() => {
    if (!loading) void SplashScreen.hideAsync();
  }, [loading]);

  // Opening a push goes straight to its screen. The one that launched the app waits until the
  // stored sessions are checked. The shop and staff mode are separate, so a push for the one
  // that isn't open now (say, a shopper's order while staff mode is on) just opens the app.
  const openedPush = useRef<string | null>(null);
  useEffect(() => {
    if (Platform.OS === "web" || loading) return;
    const open = (response: Notifications.NotificationResponse | null) => {
      const id = response?.notification.request.identifier;
      if (!response || !id || openedPush.current === id) return;
      openedPush.current = id;
      Notifications.clearLastNotificationResponse();
      const target = pushTarget(response);
      if (target && target.staff === staffSignedIn) router.push(target.href);
    };
    open(Notifications.getLastNotificationResponse());
    const subscription = Notifications.addNotificationResponseReceivedListener(open);
    return () => subscription.remove();
  }, [loading, staffSignedIn]);

  const base = scheme === "dark" ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.accent,
      background: colors.background,
      card: colors.background,
      text: colors.text,
      border: colors.border,
      notification: colors.sale,
    },
  };

  // Native tabs draw no headers, so the tab screens' titles live on the root stack.
  const tabTitles: Record<string, string> = {
    search: t("nav.shop"),
    wishlist: t("nav.wishlist"),
    cart: t("nav.cart"),
    account: t("nav.account"),
  };

  // Small settings pickers: a bottom sheet sized to its content, with a grabber.
  const settingsSheet = {
    presentation: "formSheet",
    headerShown: false,
    sheetAllowedDetents: "fitToContents",
    sheetGrabberVisible: true,
    sheetCornerRadius: 28,
    contentStyle: { backgroundColor: colors.background },
  } as const;

  if (loading) return null;

  return (
    <ThemeProvider value={navTheme}>
      <Stack
        screenOptions={{
          headerShadowVisible: false,
          headerTintColor: colors.text,
          headerStyle: { backgroundColor: colors.background },
          headerTitleStyle: { fontWeight: "600" },
          headerBackButtonDisplayMode: "minimal",
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        {/* The shop and both sign-in screens: only while no staff member is signed in. */}
        <Stack.Protected guard={!staffSignedIn} redirectTo="staff/(tabs)">
          <Stack.Screen
            name="(tabs)"
            options={({ route }) => {
              const tab = getFocusedRouteNameFromRoute(route) ?? "index";
              return {
                headerShown: tab !== "index",
                title: tabTitles[tab] ?? "",
                headerTitleAlign: "left",
                headerTitleStyle: { fontWeight: "700", fontSize: 20 },
              };
            }}
          />
          <Stack.Screen name="product/[id]" options={{ title: "", headerTransparent: true, headerStyle: { backgroundColor: "transparent" } }} />
          <Stack.Screen name="product/[id]/reviews" options={{ title: t("nav.reviews") }} />
          <Stack.Screen name="product/[id]/write-review" options={{ title: t("nav.writeReview"), presentation: "modal" }} />
          <Stack.Screen name="checkout" options={{ title: t("nav.checkout") }} />
          <Stack.Screen name="guest-checkout" options={{ title: t("guest.title") }} />
          <Stack.Screen name="orders" options={{ title: t("nav.myOrders") }} />
          <Stack.Screen name="orders/[id]" options={{ title: t("nav.order") }} />
          <Stack.Screen name="orders/[id]/return" options={{ title: t("returns.request"), presentation: "modal" }} />
          <Stack.Screen name="returns" options={{ title: t("returns.title") }} />
          <Stack.Screen name="returns/[id]" options={{ title: t("returns.one") }} />
          <Stack.Screen name="loyalty" options={{ title: t("loyalty.title") }} />
          <Stack.Screen name="gift-card" options={{ title: t("loyalty.giftCardTitle") }} />
          <Stack.Screen name="help" options={{ title: t("support.helpTitle") }} />
          <Stack.Screen name="support" options={{ title: t("support.conversations") }} />
          <Stack.Screen name="support/new" options={{ title: t("support.new") }} />
          <Stack.Screen name="support/[id]" options={{ title: t("support.conversation") }} />
          <Stack.Screen name="addresses" options={{ title: t("nav.addresses") }} />
          <Stack.Screen name="addresses/edit" options={{ title: t("nav.address"), presentation: "modal" }} />
          <Stack.Screen name="alerts" options={{ title: t("alerts.title") }} />
          <Stack.Screen name="notifications" options={{ title: t("nav.notifications") }} />
          <Stack.Screen name="account/edit" options={{ title: t("nav.editProfile") }} />
          <Stack.Screen name="account/password" options={{ title: t("nav.changePassword") }} />
          <Stack.Screen name="account/delete" options={{ title: t("nav.deleteAccount") }} />
          <Stack.Screen name="account/privacy" options={{ title: t("privacy.title") }} />
          <Stack.Screen name="account/reviews" options={{ title: t("nav.myReviews") }} />
          <Stack.Screen name="auth/sign-in" options={{ title: "", presentation: "modal" }} />
          <Stack.Screen name="auth/sign-up" options={{ title: "", presentation: "modal" }} />
          <Stack.Screen name="auth/forgot-password" options={{ title: "" }} />
          {/* Also opened from email links: agmarket://reset-password?token=… and agmarket://verify-email?token=… */}
          <Stack.Screen name="reset-password" options={{ title: "" }} />
          <Stack.Screen name="verify-email" options={{ title: "" }} />
          {/* A signed-in shopper has no way into staff mode; they sign out first. */}
          <Stack.Protected guard={status !== "signedIn"} redirectTo="(tabs)">
            <Stack.Screen name="staff/sign-in" options={{ title: "", presentation: "modal" }} />
          </Stack.Protected>
        </Stack.Protected>
        {/* Staff mode: only while signed in. Signing in drops the shop from history, so there's nothing to go back to; signing out (or an expired session) returns to the shop. */}
        <Stack.Protected guard={staffSignedIn} redirectTo="(tabs)">
          <Stack.Screen name="staff/(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="staff/order/[id]" options={{ title: t("staff.tabOrders") }} />
          <Stack.Screen name="staff/order/[id]/ship" options={{ title: t("staff.addParcel"), presentation: "modal" }} />
          <Stack.Screen name="staff/order/[id]/refund" options={{ title: t("staff.partialRefund"), presentation: "modal" }} />
          <Stack.Screen name="staff/product/[id]" options={{ title: "" }} />
          <Stack.Screen name="staff/approvals" options={{ title: t("staff.tabApprovals") }} />
          <Stack.Screen name="staff/returns" options={{ title: t("staff.returns") }} />
          <Stack.Screen name="staff/return/[id]" options={{ title: t("returns.one") }} />
          <Stack.Screen name="staff/support" options={{ title: t("staff.support") }} />
          <Stack.Screen name="staff/ticket/[id]" options={{ title: t("support.conversation") }} />
          <Stack.Screen name="staff/purchase-orders" options={{ title: t("staff.purchaseOrders") }} />
          <Stack.Screen name="staff/purchase-order/[id]" options={{ title: "" }} />
          <Stack.Screen name="staff/stocktakes" options={{ title: t("staff.stocktakes") }} />
          <Stack.Screen name="staff/stocktake/[id]" options={{ title: "" }} />
        </Stack.Protected>
        <Stack.Screen name="settings/language" options={settingsSheet} />
        <Stack.Screen name="settings/appearance" options={settingsSheet} />
        {/* Terms, privacy…; also opened from the sign-up sheet, so it has to come up over it. */}
        <Stack.Screen name="pages/[slug]" options={{ title: "", presentation: "modal" }} />
        <Stack.Screen name="stripe-redirect" options={{ headerShown: false, animation: "none" }} />
        <Stack.Screen name="+not-found" options={{ title: t("nav.notFound") }} />
      </Stack>
      {!staffSignedIn ? <TermsGate /> : null}
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
