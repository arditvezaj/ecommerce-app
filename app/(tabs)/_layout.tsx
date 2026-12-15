import { useQuery } from "@tanstack/react-query";
import { NativeTabs } from "expo-router/native-tabs";
import { Platform } from "react-native";

import { useTheme } from "@/hooks/useTheme";
import { api, queryKeys } from "@/lib/api/store";
import { useT } from "@/lib/i18n";
import { useAuth } from "@/providers/AuthProvider";
import { useCart } from "@/providers/CartProvider";

/**
 * Instagram-style floating glass tab bar, built on the platform's own tab bar.
 *
 * - iOS 26+: Liquid Glass capsule floating over the content; it shrinks to a small
 *   pill while you scroll down and comes back when you scroll up. Older iOS gets a
 *   translucent blurred bar.
 * - Icon-only tabs (labels stay as accessibility labels), outlined icons that fill in
 *   when selected, and badges for the cart and unread notifications.
 * - Android: Material 3 bottom bar with the same icon-only look.
 *
 * Native tabs don't draw headers; the tab screens' titles come from the root stack
 * (see app/_layout.tsx). The previous JS tab bar is kept, commented out, below.
 */
export default function TabLayout() {
  const { colors } = useTheme();
  const t = useT();
  const { itemCount } = useCart();
  const { status } = useAuth();
  const unread = useQuery({
    queryKey: queryKeys.unreadCount,
    queryFn: api.notifications.unreadCount,
    enabled: status === "signedIn",
    refetchInterval: 60_000,
  });
  const unreadCount = unread.data?.unreadCount ?? 0;
  const badge = (count: number) => (count > 99 ? "99+" : String(count));

  return (
    <NativeTabs
      minimizeBehavior="onScrollDown"
      tintColor={colors.text}
      iconColor={Platform.OS === "android" ? { default: colors.textSubtle, selected: colors.text } : undefined}
      labelVisibilityMode="unlabeled"
      backgroundColor={Platform.OS === "android" ? colors.surface : undefined}
      indicatorColor={colors.accentSoft}
      badgeBackgroundColor={colors.sale}
      blurEffect="systemChromeMaterial"
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Icon sf={{ default: "house", selected: "house.fill" }} md="home" />
        <NativeTabs.Trigger.Label hidden>{t("nav.home")}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="search">
        <NativeTabs.Trigger.Icon sf="magnifyingglass" md="search" />
        <NativeTabs.Trigger.Label hidden>{t("nav.shop")}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="wishlist">
        <NativeTabs.Trigger.Icon sf={{ default: "heart", selected: "heart.fill" }} md="favorite" />
        <NativeTabs.Trigger.Label hidden>{t("nav.wishlist")}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="cart">
        <NativeTabs.Trigger.Icon sf={{ default: "bag", selected: "bag.fill" }} md="shopping_bag" />
        <NativeTabs.Trigger.Label hidden>{t("nav.cart")}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Badge hidden={itemCount === 0}>{badge(itemCount)}</NativeTabs.Trigger.Badge>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="account">
        <NativeTabs.Trigger.Icon sf={{ default: "person.crop.circle", selected: "person.crop.circle.fill" }} md="account_circle" />
        <NativeTabs.Trigger.Label hidden>{t("nav.account")}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Badge hidden={unreadCount === 0}>{badge(unreadCount)}</NativeTabs.Trigger.Badge>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

/*
 * ---------------------------------------------------------------------------
 * Previous JS tab bar (labels, haptic tab buttons, headers per tab).
 * To switch back: delete the NativeTabs layout above, uncomment this block, and
 * remove the (tabs) header options in app/_layout.tsx.
 * ---------------------------------------------------------------------------
 *
 * import Ionicons from "@expo/vector-icons/Ionicons";
 * import { useQuery } from "@tanstack/react-query";
 * import { Tabs } from "expo-router";
 * import type { ComponentProps } from "react";
 *
 * import { HapticTab } from "@/components/HapticTab";
 * import { useTheme } from "@/hooks/useTheme";
 * import { api, queryKeys } from "@/lib/api/store";
 * import { useT } from "@/lib/i18n";
 * import { useAuth } from "@/providers/AuthProvider";
 * import { useCart } from "@/providers/CartProvider";
 *
 * type IconName = ComponentProps<typeof Ionicons>["name"];
 *
 * function icon(active: IconName, inactive: IconName) {
 *   function TabBarIcon({ color, focused }: { color: unknown; focused: boolean }) {
 *     return <Ionicons size={24} name={focused ? active : inactive} color={color as string} />;
 *   }
 *   return TabBarIcon;
 * }
 *
 * export default function TabLayout() {
 *   const { colors } = useTheme();
 *   const t = useT();
 *   const { itemCount } = useCart();
 *   const { status } = useAuth();
 *   const unread = useQuery({
 *     queryKey: queryKeys.unreadCount,
 *     queryFn: api.notifications.unreadCount,
 *     enabled: status === "signedIn",
 *     refetchInterval: 60_000,
 *   });
 *   const unreadCount = unread.data?.unreadCount ?? 0;
 *
 *   return (
 *     <Tabs
 *       screenOptions={{
 *         tabBarActiveTintColor: colors.text,
 *         tabBarInactiveTintColor: colors.textSubtle,
 *         tabBarButton: HapticTab,
 *         tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
 *         tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
 *         tabBarBadgeStyle: { backgroundColor: colors.sale, fontSize: 11 },
 *         headerShadowVisible: false,
 *         headerStyle: { backgroundColor: colors.background },
 *         headerTitleStyle: { fontWeight: "700", fontSize: 20 },
 *         headerTitleAlign: "left",
 *         headerTintColor: colors.text,
 *         sceneStyle: { backgroundColor: colors.background },
 *       }}
 *     >
 *       <Tabs.Screen name="index" options={{ title: t("nav.home"), headerShown: false, tabBarIcon: icon("home", "home-outline") }} />
 *       <Tabs.Screen name="search" options={{ title: t("nav.shop"), tabBarIcon: icon("search", "search-outline") }} />
 *       <Tabs.Screen name="wishlist" options={{ title: t("nav.wishlist"), tabBarIcon: icon("heart", "heart-outline") }} />
 *       <Tabs.Screen
 *         name="cart"
 *         options={{ title: t("nav.cart"), tabBarIcon: icon("bag", "bag-outline"), tabBarBadge: itemCount > 0 ? itemCount : undefined }}
 *       />
 *       <Tabs.Screen
 *         name="account"
 *         options={{
 *           title: t("nav.account"),
 *           tabBarIcon: icon("person", "person-outline"),
 *           tabBarBadge: unreadCount > 0 ? unreadCount : undefined,
 *         }}
 *       />
 *     </Tabs>
 *   );
 * }
 */
