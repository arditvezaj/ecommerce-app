import { useInfiniteQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { ActivityIndicator, FlatList, View } from "react-native";

import { ReviewExtras } from "@/components/reviews/ReviewExtras";
import { Stars } from "@/components/ui/Bits";
import { Bone, ListRowSkeleton, SkeletonPulse } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { radius, screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useRefreshControl } from "@/hooks/useRefreshControl";
import { useFormatDate } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { api, queryKeys } from "@/lib/api/store";
import { useT } from "@/lib/i18n";

export default function ReviewsScreen() {
  const bottomPadding = useBottomPadding();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const t = useT();
  const formatDate = useFormatDate();
  const reviews = useInfiniteQuery({
    queryKey: [...queryKeys.reviews(id), "all"],
    queryFn: ({ pageParam }) => api.catalog.reviews(id, pageParam, 20),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.page < last.meta.totalPages ? last.meta.page + 1 : undefined),
  });
  const refreshControl = useRefreshControl(() => reviews.refetch());

  if (reviews.data === undefined) {
    if (reviews.error) return <ErrorState error={reviews.error} onRetry={() => reviews.refetch()} />;
    return (
      <SkeletonPulse style={{ padding: screenPadding, gap: spacing.md }}>
        {/* Rating summary */}
        <View style={{ flexDirection: "row", gap: spacing.xl, padding: spacing.lg, marginBottom: spacing.sm, borderRadius: radius.lg, backgroundColor: colors.surface }}>
          <View style={{ alignItems: "center", gap: spacing.xs }}>
            <Bone width={48} height={32} />
            <Bone width={76} height={14} />
            <Bone width={56} height={10} />
          </View>
          <View style={{ flex: 1, gap: spacing.sm, justifyContent: "center" }}>
            {[0, 1, 2, 3, 4].map((index) => (
              <Bone key={index} height={6} radius={3} />
            ))}
          </View>
        </View>
        {[0, 1, 2].map((index) => (
          <ListRowSkeleton key={index} variant="review" />
        ))}
      </SkeletonPulse>
    );
  }
  const summary = reviews.data.pages[0].summary;
  const items = reviews.data.pages.flatMap((page) => page.data);
  const maxCount = Math.max(1, ...Object.values(summary.distribution));

  return (
    <FlatList
      data={items}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ padding: screenPadding, gap: spacing.md, flexGrow: 1, paddingBottom: bottomPadding }}
      refreshControl={refreshControl}
      onEndReached={() => reviews.hasNextPage && !reviews.isFetchingNextPage && void reviews.fetchNextPage()}
      ListHeaderComponent={
        summary.count > 0 ? (
          <View style={{ flexDirection: "row", gap: spacing.xl, padding: spacing.lg, marginBottom: spacing.sm, borderRadius: radius.lg, backgroundColor: colors.surface }}>
            <View style={{ alignItems: "center", justifyContent: "center", gap: spacing.xs }}>
              <Text variant="display">{summary.average.toFixed(1)}</Text>
              <Stars rating={summary.average} />
              <Text variant="caption" tone="subtle">
                {t.plural("reviews.count", summary.count)}
              </Text>
            </View>
            <View style={{ flex: 1, gap: spacing.xs, justifyContent: "center" }}>
              {[5, 4, 3, 2, 1].map((star) => {
                const count = summary.distribution[star] ?? 0;
                return (
                  <View key={star} style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
                    <Text variant="caption" tone="muted" style={{ width: 10 }}>
                      {star}
                    </Text>
                    <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.surfaceMuted, overflow: "hidden" }}>
                      <View style={{ width: `${(count / maxCount) * 100}%`, height: "100%", backgroundColor: colors.star }} />
                    </View>
                    <Text variant="caption" tone="subtle" style={{ width: 24, textAlign: "right" }}>
                      {count}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        ) : undefined
      }
      renderItem={({ item }) => (
        <View style={{ gap: spacing.xs, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Stars rating={item.rating} size={13} />
            <Text variant="caption" tone="subtle">
              {formatDate(item.createdAt)}
            </Text>
          </View>
          {item.title ? <Text variant="headline">{item.title}</Text> : null}
          <Text tone="muted">{item.comment}</Text>
          <ReviewExtras review={item} />
          <Text variant="caption" tone="subtle">
            {item.authorName}
          </Text>
        </View>
      )}
      ListFooterComponent={reviews.isFetchingNextPage ? <ActivityIndicator color={colors.textSubtle} /> : undefined}
      ListEmptyComponent={<EmptyState icon="chatbubbles-outline" title={t("reviews.emptyTitle")} message={t("reviews.emptyMessage")} />}
    />
  );
}
