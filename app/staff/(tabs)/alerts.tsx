import Ionicons from "@expo/vector-icons/Ionicons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useNavigation } from "expo-router";
import { useLayoutEffect } from "react";
import { FlatList, Pressable, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { radius, screenPadding, spacing } from "@/constants/theme";
import { useRefreshControl } from "@/hooks/useRefreshControl";
import { useFormatDate } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { staffApi, staffKeys, type StaffNotification } from "@/lib/api/staff";
import { useT } from "@/lib/i18n";
import { useStaff } from "@/providers/StaffProvider";

const ICONS: Record<string, "receipt-outline" | "cube-outline" | "notifications-outline"> = {
  orders: "receipt-outline",
  inventory: "cube-outline",
};

/** Staff alerts: new orders, low stock, refund requests (shared with the web panel). */
export default function StaffAlertsScreen() {
  const t = useT();
  const { colors } = useTheme();
  const formatDate = useFormatDate();
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const { can } = useStaff();
  const alerts = useQuery({ queryKey: staffKeys.notifications, queryFn: staffApi.notifications.list, refetchInterval: 60_000 });
  // The tab badge reads the unread count, so a pull refreshes it with the list.
  const refreshControl = useRefreshControl(() => Promise.all([alerts.refetch(), queryClient.invalidateQueries({ queryKey: staffKeys.unread })]));

  const refreshCounts = () => {
    void queryClient.invalidateQueries({ queryKey: staffKeys.notifications });
    void queryClient.invalidateQueries({ queryKey: staffKeys.unread });
  };
  const markAll = useMutation({ mutationFn: staffApi.notifications.markAllRead, onSuccess: refreshCounts });
  const canUpdate = can("notifications", "update");

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: canUpdate
        ? () => <Button title={t("staff.markAllRead")} variant="ghost" size="sm" loading={markAll.isPending} onPress={() => markAll.mutate()} />
        : undefined,
    });
  }, [navigation, canUpdate, markAll, t]);

  const open = (alert: StaffNotification) => {
    if (!alert.read && canUpdate) void staffApi.notifications.markRead(alert.id).then(refreshCounts, () => undefined);
    if (!alert.targetId) return;
    if (alert.module === "orders") router.push({ pathname: "/staff/order/[id]", params: { id: alert.targetId } });
    else if (alert.module === "inventory") router.push({ pathname: "/staff/product/[id]", params: { id: alert.targetId } });
  };

  if (alerts.data === undefined) {
    return alerts.error ? <ErrorState error={alerts.error} onRetry={() => alerts.refetch()} /> : <ListSkeleton variant="notification" count={6} gap={spacing.sm} />;
  }
  return (
    <FlatList
      data={alerts.data.data}
      keyExtractor={(alert) => alert.id}
      contentContainerStyle={{ padding: screenPadding, gap: spacing.sm, flexGrow: 1 }}
      refreshControl={refreshControl}
      ListEmptyComponent={<EmptyState icon="notifications-off-outline" title={t("staff.alertsEmptyTitle")} message={t("staff.alertsEmptyMessage")} />}
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          onPress={() => open(item)}
          style={({ pressed }) => ({
            flexDirection: "row",
            gap: spacing.md,
            padding: spacing.lg,
            borderRadius: radius.lg,
            borderCurve: "continuous",
            backgroundColor: colors.surface,
            opacity: pressed ? 0.8 : 1,
          })}
        >
          <View style={{ width: 36, height: 36, borderRadius: radius.full, alignItems: "center", justifyContent: "center", backgroundColor: item.read ? colors.surfaceMuted : colors.accentSoft }}>
            <Ionicons name={ICONS[item.module] ?? "notifications-outline"} size={18} color={item.read ? colors.textMuted : colors.accent} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="callout" style={{ fontWeight: item.read ? "500" : "700" }}>
              {item.title}
            </Text>
            <Text variant="subhead" tone="muted">
              {item.body}
            </Text>
            <Text variant="caption" tone="subtle">
              {formatDate(item.createdAt, true)}
            </Text>
          </View>
          {!item.read ? <View style={{ width: 8, height: 8, marginTop: 6, borderRadius: 4, backgroundColor: colors.sale }} /> : null}
        </Pressable>
      )}
    />
  );
}
