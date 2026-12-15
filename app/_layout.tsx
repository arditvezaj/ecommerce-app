import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as Notifications from "expo-notifications";
import { DarkTheme, DefaultTheme, router, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { Platform } from "react-native";
import "react-native-reanimated";

import { useTheme } from "@/hooks/useTheme";
import { ApiError } from "@/lib/api/client";
import { orderIdFromNotification } from "@/lib/push";
import { AuthProvider, useAuth } from "@/providers/AuthProvider";
import { CartProvider } from "@/providers/CartProvider";

void SplashScreen.preventAutoHideAsync();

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
      <AuthProvider>
        <CartProvider>
          <Navigation />
        </CartProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

function Navigation() {
  const { colors, scheme } = useTheme();
  const { status } = useAuth();

  // Keep the splash up until the stored session has been checked, so the
  // account screen never flashes "signed out" on launch.
  useEffect(() => {
    if (status !== "loading") void SplashScreen.hideAsync();
  }, [status]);

  // Opening a push about an order goes straight to that order.
  useEffect(() => {
    if (Platform.OS === "web") return;
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const orderId = orderIdFromNotification(response);
      if (orderId) router.push({ pathname: "/orders/[id]", params: { id: orderId } });
    });
    return () => subscription.remove();
  }, []);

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

  if (status === "loading") return null;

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
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="product/[id]" options={{ title: "", headerTransparent: true }} />
        <Stack.Screen name="product/[id]/reviews" options={{ title: "Reviews" }} />
        <Stack.Screen name="product/[id]/write-review" options={{ title: "Write a review", presentation: "modal" }} />
        <Stack.Screen name="checkout" options={{ title: "Checkout" }} />
        <Stack.Screen name="orders" options={{ title: "My orders" }} />
        <Stack.Screen name="orders/[id]" options={{ title: "Order" }} />
        <Stack.Screen name="addresses" options={{ title: "Addresses" }} />
        <Stack.Screen name="addresses/edit" options={{ title: "Address", presentation: "modal" }} />
        <Stack.Screen name="notifications" options={{ title: "Notifications" }} />
        <Stack.Screen name="account/edit" options={{ title: "Edit profile" }} />
        <Stack.Screen name="account/password" options={{ title: "Change password" }} />
        <Stack.Screen name="account/delete" options={{ title: "Delete account" }} />
        <Stack.Screen name="account/reviews" options={{ title: "My reviews" }} />
        <Stack.Screen name="auth/sign-in" options={{ title: "", presentation: "modal" }} />
        <Stack.Screen name="auth/sign-up" options={{ title: "", presentation: "modal" }} />
        <Stack.Screen name="+not-found" options={{ title: "Not found" }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
