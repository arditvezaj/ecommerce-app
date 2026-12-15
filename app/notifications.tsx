import Ionicons from "@expo/vector-icons/Ionicons";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { router, Stack } from "expo-router";
import { ActivityIndicator, Alert, FlatList, Pressable, RefreshControl, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { radius, screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { formatDate } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { errorMessage } from "@/lib/api/client";
import { api, queryKeys } from "@/lib/api/store";
import type { AppNotification } from "@/lib/api/types";

export default function NotificationsScreen() {
  const bottomPadding = useBottomPadding();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const list = useInfiniteQuery({
    queryKey: queryKeys.notifications,
    queryFn: ({ pageParam }) => api.notifications.list(pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.page < last.meta.totalPages ? last.meta.page + 1 : undefined),
  });
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
    queryClient.invalidateQueries({ queryKey: queryKeys.unreadCount });
  };
  const onError = (error: unknown) => Alert.alert("Notifications", errorMessage(error));
  const markRead = useMutation({ mutationFn: api.notifications.markRead, onSuccess: refresh });
  const markAll = useMutation({ mutationFn: api.notifications.markAllRead, onSuccess: refresh, onError });
  const remove = useMutation({ mutationFn: api.notifications.remove, onSuccess: refresh, onError });

  const items = list.data?.pages.flatMap((page) => page.data) ?? [];
  const unread = list.data?.pages[0]?.unreadCount ?? 0;

  const open = (notification: AppNotification) => {
    if (!notification.read) markRead.mutate(notification.id);
    if (notification.module === "orders" && notification.targetId) {
      router.push({ pathname: "/orders/[id]", params: { id: notification.targetId } });
    }
  };

  if (list.data === undefined) {
    return list.error ? <ErrorState error={list.error} onRetry={() => list.refetch()} /> : <LoadingState />;
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () =>
            unread > 0 ? (
              <Pressable accessibilityRole="button" hitSlop={8} onPress={() => markAll.mutate()} disabled={markAll.isPending}>
                <Text variant="callout" tone="accent">
                  Mark all read
                </Text>
              </Pressable>
            ) : null,
        }}
      />
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: screenPadding, gap: spacing.sm, flexGrow: 1, paddingBottom: bottomPadding }}
        onEndReached={() => list.hasNextPage && !list.isFetchingNextPage && void list.fetchNextPage()}
        refreshControl={<RefreshControl refreshing={list.isRefetching} onRefresh={() => void list.refetch()} tintColor={colors.textMuted} />}
        ListFooterComponent={list.isFetchingNextPage ? <ActivityIndicator color={colors.textSubtle} /> : undefined}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityHint={item.read ? undefined : "Unread"}
            onPress={() => open(item)}
            onLongPress={() =>
              Alert.alert("Delete notification?", item.title, [
                { text: "Cancel", style: "cancel" },
                { text: "Delete", style: "destructive", onPress: () => remove.mutate(item.id) },
              ])
            }
            style={({ pressed }) => ({ flexDirection: "row", gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface, opacity: pressed ? 0.8 : 1 })}
          >
            <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: item.read ? colors.surfaceMuted : colors.accentSoft }}>
              <Ionicons name={item.module === "orders" ? "cube-outline" : "notifications-outline"} size={20} color={item.read ? colors.textMuted : colors.accent} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
                <Text variant="callout" style={{ flex: 1, fontWeight: item.read ? "500" : "700" }} numberOfLines={1}>
                  {item.title}
                </Text>
                {!item.read ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.sale }} /> : null}
              </View>
              <Text variant="subhead" tone="muted">
                {item.message}
              </Text>
              <Text variant="caption" tone="subtle">
                {formatDate(item.createdAt, true)}
              </Text>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          <EmptyState
            icon="notifications-outline"
            title="You're all caught up"
            message="Order updates and news will show up here."
            action={<Button title="Refresh" variant="outline" size="sm" onPress={() => list.refetch()} />}
          />
        }
      />
    </>
  );
}
