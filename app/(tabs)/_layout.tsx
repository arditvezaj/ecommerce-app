import Ionicons from "@expo/vector-icons/Ionicons";
import { useQuery } from "@tanstack/react-query";
import { Tabs } from "expo-router";
import type { ComponentProps } from "react";

import { HapticTab } from "@/components/HapticTab";
import { useTheme } from "@/hooks/useTheme";
import { api, queryKeys } from "@/lib/api/store";
import { useAuth } from "@/providers/AuthProvider";
import { useCart } from "@/providers/CartProvider";

type IconName = ComponentProps<typeof Ionicons>["name"];

function icon(active: IconName, inactive: IconName) {
  function TabBarIcon({ color, focused }: { color: unknown; focused: boolean }) {
    return <Ionicons size={24} name={focused ? active : inactive} color={color as string} />;
  }
  return TabBarIcon;
}

export default function TabLayout() {
  const { colors } = useTheme();
  const { itemCount } = useCart();
  const { status } = useAuth();
  const unread = useQuery({
    queryKey: queryKeys.unreadCount,
    queryFn: api.notifications.unreadCount,
    enabled: status === "signedIn",
    refetchInterval: 60_000,
  });
  const unreadCount = unread.data?.unreadCount ?? 0;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.textSubtle,
        tabBarButton: HapticTab,
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarBadgeStyle: { backgroundColor: colors.sale, fontSize: 11 },
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.background },
        headerTitleStyle: { fontWeight: "700", fontSize: 20 },
        headerTitleAlign: "left",
        headerTintColor: colors.text,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Home", headerShown: false, tabBarIcon: icon("home", "home-outline") }} />
      <Tabs.Screen name="search" options={{ title: "Shop", tabBarIcon: icon("search", "search-outline") }} />
      <Tabs.Screen name="wishlist" options={{ title: "Wishlist", tabBarIcon: icon("heart", "heart-outline") }} />
      <Tabs.Screen
        name="cart"
        options={{ title: "Cart", tabBarIcon: icon("bag", "bag-outline"), tabBarBadge: itemCount > 0 ? itemCount : undefined }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: "Account",
          tabBarIcon: icon("person", "person-outline"),
          tabBarBadge: unreadCount > 0 ? unreadCount : undefined,
        }}
      />
    </Tabs>
  );
}
