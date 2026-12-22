import Ionicons from "@expo/vector-icons/Ionicons";
import { useQuery } from "@tanstack/react-query";
import { Redirect, Tabs } from "expo-router";
import type { ComponentProps } from "react";

import { HapticTab } from "@/components/HapticTab";
import { LoadingState } from "@/components/ui/States";
import { useTheme } from "@/hooks/useTheme";
import { staffApi, staffKeys } from "@/lib/api/staff";
import { useT } from "@/lib/i18n";
import { useStaff } from "@/providers/StaffProvider";

type IconName = ComponentProps<typeof Ionicons>["name"];

function icon(active: IconName, inactive: IconName) {
  function TabBarIcon({ color, focused }: { color: unknown; focused: boolean }) {
    return <Ionicons size={24} name={focused ? active : inactive} color={color as string} />;
  }
  return TabBarIcon;
}

/**
 * Staff mode: its own labelled tab bar so it never looks like the shop.
 * Tabs a staff member can't use are hidden (the backend enforces the same).
 */
export default function StaffTabLayout() {
  const { colors } = useTheme();
  const t = useT();
  const { status, can } = useStaff();
  const unread = useQuery({
    queryKey: staffKeys.unread,
    queryFn: staffApi.notifications.unreadCount,
    enabled: status === "signedIn",
    refetchInterval: 60_000,
  });

  if (status === "loading") return <LoadingState />;
  if (status === "signedOut") return <Redirect href="/staff/sign-in" />;

  const unreadCount = unread.data ?? 0;
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.accent,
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
      <Tabs.Screen
        name="orders"
        options={{ title: t("staff.tabOrders"), tabBarIcon: icon("receipt", "receipt-outline"), href: can("orders", "view") ? undefined : null }}
      />
      <Tabs.Screen name="scan" options={{ title: t("staff.tabScan"), tabBarIcon: icon("barcode", "barcode-outline") }} />
      <Tabs.Screen
        name="tasks"
        options={{
          title: t("staff.tabTasks"),
          tabBarIcon: icon("checkmark-done-circle", "checkmark-done-circle-outline"),
          href: can("orders", "view") || can("support", "view") || can("inventory", "view") ? undefined : null,
        }}
      />
      <Tabs.Screen
        name="alerts"
        options={{
          title: t("staff.tabAlerts"),
          tabBarIcon: icon("notifications", "notifications-outline"),
          tabBarBadge: unreadCount > 0 ? (unreadCount > 99 ? "99+" : unreadCount) : undefined,
          href: can("notifications", "view") ? undefined : null,
        }}
      />
      <Tabs.Screen name="profile" options={{ title: t("staff.tabProfile"), tabBarIcon: icon("person-circle", "person-circle-outline") }} />
    </Tabs>
  );
}
