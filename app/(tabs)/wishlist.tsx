import { router } from "expo-router";
import { FlatList, RefreshControl, useWindowDimensions } from "react-native";

import { ProductCard } from "@/components/product/ProductCard";
import { SignInPrompt } from "@/components/SignInPrompt";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/States";
import { screenPadding, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useWishlist } from "@/hooks/useWishlist";
import { useT } from "@/lib/i18n";
import { useAuth } from "@/providers/AuthProvider";

export default function WishlistScreen() {
  const { status } = useAuth();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const { query } = useWishlist();
  const t = useT();
  const columnWidth = (width - screenPadding * 2 - spacing.md) / 2;

  if (status !== "signedIn") {
    return <SignInPrompt icon="heart-outline" title={t("wishlist.signInTitle")} message={t("wishlist.signInMessage")} />;
  }
  if (query.data === undefined) {
    return query.error ? <ErrorState error={query.error} onRetry={() => query.refetch()} /> : <LoadingState />;
  }

  return (
    <FlatList
      data={query.data}
      keyExtractor={(item) => item.id}
      numColumns={2}
      // Rows are two tall cards: render a few at a time instead of the default 10/21-screen window.
      initialNumToRender={6}
      maxToRenderPerBatch={6}
      windowSize={7}
      columnWrapperStyle={{ gap: spacing.md, paddingHorizontal: screenPadding }}
      contentContainerStyle={{ paddingTop: spacing.md, paddingBottom: spacing.xxl, gap: spacing.xl, flexGrow: 1 }}
      renderItem={({ item }) => <ProductCard product={item.product} width={columnWidth} />}
      refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} tintColor={colors.textMuted} />}
      ListEmptyComponent={
        <EmptyState
          icon="heart-outline"
          title={t("wishlist.emptyTitle")}
          message={t("wishlist.emptyMessage")}
          action={<Button title={t("wishlist.browseProducts")} variant="outline" size="sm" onPress={() => router.navigate("/search")} />}
        />
      }
    />
  );
}
