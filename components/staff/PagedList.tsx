import Ionicons from "@expo/vector-icons/Ionicons";
import { keepPreviousData, useInfiniteQuery, type QueryKey } from "@tanstack/react-query";
import type { ComponentProps, ReactElement } from "react";
import { ActivityIndicator, FlatList, Pressable, ScrollView, View } from "react-native";

import { Chip } from "@/components/ui/Bits";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState, InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { radius, screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useRefreshControl } from "@/hooks/useRefreshControl";
import { useTheme } from "@/hooks/useTheme";
import { errorMessage } from "@/lib/api/client";
import type { Paginated } from "@/lib/api/types";
import { useT } from "@/lib/i18n";
import { useStaff } from "@/providers/StaffProvider";
import type { PermissionModule } from "@/lib/api/staff";

/** One of the staff work queues: filter chips on top, then pages of cards that keep themselves fresh. */
export function PagedList<T extends { id: string }, F extends string>({
  queryKey,
  fetchPage,
  renderItem,
  filters,
  filter,
  onFilter,
  header,
  emptyIcon,
  emptyTitle,
  module,
}: {
  queryKey: QueryKey;
  fetchPage: (page: number) => Promise<Paginated<T>>;
  renderItem: (item: T) => ReactElement;
  filters?: { key: F; label: string }[];
  filter?: F;
  onFilter?: (key: F) => void;
  header?: ReactElement;
  emptyIcon: ComponentProps<typeof Ionicons>["name"];
  emptyTitle: string;
  /** Who may see the queue; reached from a link, the screen may open for anyone. */
  module: PermissionModule;
}) {
  const t = useT();
  const { colors } = useTheme();
  const { can } = useStaff();
  const allowed = can(module, "view");
  const bottomPadding = useBottomPadding();
  const list = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => fetchPage(pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.page < last.meta.totalPages ? last.meta.page + 1 : undefined),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
    enabled: allowed,
  });
  const refreshControl = useRefreshControl(() => list.refetch());
  if (!allowed) return <EmptyState icon="lock-closed-outline" title={t("staff.noAccess")} />;

  return (
    <View style={{ flex: 1 }}>
      {filters ? (
        <View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingHorizontal: screenPadding, paddingVertical: spacing.sm }}>
            {filters.map((item) => (
              <Chip key={item.key} label={item.label} selected={item.key === filter} onPress={() => onFilter?.(item.key)} />
            ))}
          </ScrollView>
        </View>
      ) : null}
      {list.data === undefined ? (
        list.error ? (
          <ErrorState error={list.error} onRetry={() => list.refetch()} />
        ) : (
          <ListSkeleton variant="staffOrder" count={5} style={{ paddingTop: spacing.sm }} />
        )
      ) : (
        <FlatList
          data={list.data.pages.flatMap((page) => page.data)}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => renderItem(item)}
          contentContainerStyle={{ padding: screenPadding, paddingTop: spacing.sm, gap: spacing.md, flexGrow: 1, paddingBottom: bottomPadding, opacity: list.isPlaceholderData ? 0.5 : 1 }}
          refreshControl={refreshControl}
          onEndReached={() => list.hasNextPage && !list.isFetchingNextPage && void list.fetchNextPage()}
          ListHeaderComponent={
            header || list.error ? (
              <View style={{ gap: spacing.md }}>
                {list.error ? <InlineNotice message={errorMessage(list.error)} actionLabel={t("common.retry")} onPress={() => void list.refetch()} /> : null}
                {header}
              </View>
            ) : undefined
          }
          ListFooterComponent={list.isFetchingNextPage ? <ActivityIndicator color={colors.textSubtle} /> : undefined}
          ListEmptyComponent={<EmptyState icon={emptyIcon} title={emptyTitle} />}
        />
      )}
    </View>
  );
}

/** A card in a staff queue: title and badge, then what it is about. */
export function QueueCard({ title, badge, lines, onPress }: { title: string; badge?: ReactElement; lines: (string | null | undefined)[]; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({ gap: spacing.xs, padding: spacing.lg, borderRadius: radius.lg, borderCurve: "continuous", backgroundColor: colors.surface, opacity: pressed ? 0.8 : 1 })}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm }}>
        <Text variant="headline" numberOfLines={1} style={{ flexShrink: 1 }}>
          {title}
        </Text>
        {badge}
      </View>
      {lines.filter(Boolean).map((line, index) => (
        <Text key={index} variant={index ? "caption" : "subhead"} tone={index ? "subtle" : "muted"} numberOfLines={2}>
          {line}
        </Text>
      ))}
    </Pressable>
  );
}
