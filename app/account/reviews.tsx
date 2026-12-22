import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { FlatList, Pressable, View } from "react-native";

import { ReviewExtras } from "@/components/reviews/ReviewExtras";
import { StatusBadge, Stars } from "@/components/ui/Bits";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { radius, screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useRefreshControl } from "@/hooks/useRefreshControl";
import { useFormatDate } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { api, queryKeys } from "@/lib/api/store";
import { useT } from "@/lib/i18n";

export default function MyReviewsScreen() {
  const t = useT();
  const formatDate = useFormatDate();
  const bottomPadding = useBottomPadding();
  const { colors } = useTheme();
  const reviews = useQuery({ queryKey: queryKeys.myReviews, queryFn: () => api.reviews.mine() });
  const refreshControl = useRefreshControl(() => reviews.refetch());

  if (reviews.data === undefined) {
    return reviews.error ? <ErrorState error={reviews.error} onRetry={() => reviews.refetch()} /> : <ListSkeleton variant="review" count={4} />;
  }

  return (
    <FlatList
      data={reviews.data.data}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ padding: screenPadding, gap: spacing.md, flexGrow: 1, paddingBottom: bottomPadding }}
      refreshControl={refreshControl}
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push({ pathname: "/product/[id]", params: { id: item.productId } })}
          style={{ gap: spacing.sm, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface }}
        >
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm }}>
            <Text variant="headline" numberOfLines={1} style={{ flex: 1 }}>
              {item.productName ?? t("account.productFallback")}
            </Text>
            <StatusBadge status={item.status} />
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
            <Stars rating={item.rating} size={13} />
            <Text variant="caption" tone="subtle">
              {formatDate(item.createdAt)}
            </Text>
          </View>
          {item.title ? <Text variant="callout">{item.title}</Text> : null}
          <Text variant="subhead" tone="muted" numberOfLines={4}>
            {item.comment}
          </Text>
          <ReviewExtras review={item} />
        </Pressable>
      )}
      ListEmptyComponent={<EmptyState icon="star-outline" title={t("account.noReviews")} message={t("account.noReviewsMessage")} />}
    />
  );
}
