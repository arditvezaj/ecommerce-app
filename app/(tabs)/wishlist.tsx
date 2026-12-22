import { router } from "expo-router";
import { FlatList, ScrollView, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ProductCard } from "@/components/product/ProductCard";
import { SignInPrompt } from "@/components/SignInPrompt";
import { Button } from "@/components/ui/Button";
import { ProductGridSkeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { screenPadding, spacing } from "@/constants/theme";
import { useRefreshControl } from "@/hooks/useRefreshControl";
import { useWishlist } from "@/hooks/useWishlist";
import { useT } from "@/lib/i18n";
import { useAuth } from "@/providers/AuthProvider";

export default function WishlistScreen() {
  const { status } = useAuth();
  const { width } = useWindowDimensions();
  const { query } = useWishlist();
  const t = useT();
  const refreshControl = useRefreshControl(() => query.refetch());
  // Floored: two fractional widths plus the gap can round past the row width and wrap to one column.
  const columnWidth = Math.floor((width - screenPadding * 2 - spacing.md) / 2);

  // Full-screen states are padded for the floating tab bar on iOS so they center in the visible area.
  if (status !== "signedIn") {
    return (
      <SafeAreaView edges={["bottom"]} style={{ flex: 1 }}>
        <SignInPrompt icon="heart-outline" title={t("wishlist.signInTitle")} message={t("wishlist.signInMessage")} />
      </SafeAreaView>
    );
  }
  if (query.data === undefined && query.error) {
    return (
      <SafeAreaView edges={["bottom"]} style={{ flex: 1 }}>
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      </SafeAreaView>
    );
  }
  if (query.data === undefined) {
    return (
      // Same insets as the list below, so the placeholders sit where the cards will appear.
      <ScrollView contentInsetAdjustmentBehavior="automatic" scrollEnabled={false} contentContainerStyle={{ paddingTop: spacing.md }}>
        <ProductGridSkeleton count={6} columnWidth={columnWidth} />
      </ScrollView>
    );
  }

  return (
    <FlatList
      // Explicit, not left to native tabs: iOS insets the list for the header and the floating tab bar.
      contentInsetAdjustmentBehavior="automatic"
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
      refreshControl={refreshControl}
      ListEmptyComponent={
        // The list runs under the floating tab bar on iOS; this pads by that overlap so the message centers in view.
        <SafeAreaView edges={["bottom"]} style={{ flex: 1 }}>
          <EmptyState
            icon="heart-outline"
            title={t("wishlist.emptyTitle")}
            message={t("wishlist.emptyMessage")}
            action={<Button title={t("wishlist.browseProducts")} variant="outline" size="sm" onPress={() => router.navigate("/search")} />}
          />
        </SafeAreaView>
      }
    />
  );
}
