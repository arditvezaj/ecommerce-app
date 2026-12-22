import { useState } from "react";
import { RefreshControl } from "react-native";
import { useTheme } from "@/hooks/useTheme";

/**
 * Pull-to-refresh for a ScrollView / FlatList.
 *
 * The spinner follows the pull itself, not the queries' `isRefetching`: background
 * refetches (polling, window focus, invalidation after a mutation) update the content
 * quietly instead of dragging the list down with a spinner the user didn't ask for.
 * It stays up until every refetch has settled, so the gesture ends on fresh data.
 *
 *   const refreshControl = useRefreshControl(() => Promise.all([orders.refetch(), unread.refetch()]));
 *   <FlatList refreshControl={refreshControl} … />
 *
 * Call it before any early return, like every hook.
 */
export function useRefreshControl(refresh: () => Promise<unknown> | void) {
  const { colors } = useTheme();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refresh();
    } catch {
      // Screens show their own refresh errors (InlineNotice / ErrorState) from the query state.
    } finally {
      setRefreshing(false);
    }
  };

  return <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.textMuted} colors={[colors.accent]} progressBackgroundColor={colors.surface} />;
}
