import Ionicons from "@expo/vector-icons/Ionicons";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { FlatList, Platform, Pressable, ScrollView, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Image } from "expo-image";

import { PromoCarousel } from "@/components/home/PromoCarousel";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductRow } from "@/components/product/ProductRow";
import { IconButton } from "@/components/ui/Button";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { Bone, CategoryRowSkeleton, ProductGridSkeleton, ProductRowSkeleton, PromoSkeleton, SectionHeaderSkeleton, SkeletonPulse } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState, InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { radius, screenPadding, spacing } from "@/constants/theme";
import { useRefreshControl } from "@/hooks/useRefreshControl";
import { useStoreConfig } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { api, queryKeys } from "@/lib/api/store";
import type { Category } from "@/lib/api/types";
import { useI18n, useT } from "@/lib/i18n";
import { useAuth } from "@/providers/AuthProvider";

const FEATURED = { featured: true, pageSize: 10 } as const;
const NEWEST = { sortField: "newest", sortDirection: "desc", pageSize: 10 } as const;

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const { customer, status } = useAuth();
  const signedIn = status === "signedIn";
  const config = useStoreConfig();
  const { t, language } = useI18n();
  const promotions = useQuery({ queryKey: queryKeys.promotions(language), queryFn: () => api.catalog.promotions(language) });
  const categories = useQuery({ queryKey: queryKeys.categories, queryFn: api.catalog.categories });
  const featured = useQuery({ queryKey: queryKeys.products(FEATURED), queryFn: () => api.catalog.products(FEATURED) });
  const newest = useQuery({ queryKey: queryKeys.products(NEWEST), queryFn: () => api.catalog.products(NEWEST) });
  const recent = useQuery({ queryKey: queryKeys.recentlyViewed, queryFn: api.recentlyViewed.list, enabled: signedIn });

  const refresh = () => Promise.all([signedIn ? recent.refetch() : null, config.refetch(), promotions.refetch(), categories.refetch(), featured.refetch(), newest.refetch()]);
  const refreshControl = useRefreshControl(refresh);

  const cardWidth = Math.min(200, (width - screenPadding * 2 - spacing.md) / 2.2);
  // Floored: two fractional widths plus the gap can round past the row width and wrap to one column.
  const gridWidth = Math.floor((width - screenPadding * 2 - spacing.md) / 2);
  const firstName = customer?.name.split(" ")[0];
  const featuredItems = featured.data?.data ?? [];

  if (newest.data === undefined && newest.error && !featured.data) {
    return <ErrorState error={newest.error} onRetry={() => void refresh()} style={{ paddingTop: insets.top }} />;
  }

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      // iOS native tabs already inset the first scroll view for the status bar.
      contentContainerStyle={{ paddingTop: (Platform.OS === "ios" ? 0 : insets.top) + spacing.sm, paddingBottom: spacing.xxl, gap: spacing.xl }}
      refreshControl={refreshControl}
    >
      {/* Header */}
      <View style={{ paddingHorizontal: screenPadding, flexDirection: "row", alignItems: "center", gap: spacing.md }}>
        <StoreLogo uri={config.data?.storeLogoUrl} />
        <View style={{ flex: 1 }}>
          <Text variant="subhead" tone="muted">
            {firstName ? t("home.greeting", { name: firstName }) : t("nav.welcome")}
          </Text>
          {config.isLoading ? (
            <SkeletonPulse style={{ paddingVertical: 2 }}>
              <Bone width={160} height={28} />
            </SkeletonPulse>
          ) : (
            <Text variant="display" numberOfLines={1}>
              {config.data?.storeName ?? t("nav.shop")}
            </Text>
          )}
        </View>
        {customer ? (
          <IconButton icon="notifications-outline" label={t("nav.notifications")} onPress={() => router.push("/notifications")} filled />
        ) : null}
      </View>

      {/* Search entry */}
      <Pressable
        accessibilityRole="search"
        accessibilityLabel={t("shop.searchProducts")}
        onPress={() => router.push({ pathname: "/search", params: { focus: "1" } })}
        style={({ pressed }) => ({
          marginHorizontal: screenPadding,
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.sm,
          height: 50,
          paddingHorizontal: spacing.lg,
          borderRadius: radius.full,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          opacity: pressed ? 0.8 : 1,
        })}
      >
        <Ionicons name="search" size={18} color={colors.textSubtle} />
        <Text tone="subtle">{t("home.searchHint")}</Text>
      </Pressable>

      {/* Deals, seasonal sales, giveaways */}
      {promotions.isLoading ? <PromoSkeleton /> : promotions.data && promotions.data.length > 0 ? <PromoCarousel promotions={promotions.data} /> : null}

      {newest.error && newest.data ? (
        <View style={{ paddingHorizontal: screenPadding }}>
          <InlineNotice message={t("home.refreshFailed")} onPress={() => void refresh()} actionLabel={t("common.retry")} />
        </View>
      ) : null}

      {/* Categories */}
      {categories.isLoading ? (
        <View style={{ gap: spacing.md }}>
          <SectionHeaderSkeleton />
          <CategoryRowSkeleton />
        </View>
      ) : categories.data && categories.data.length > 0 ? (
        <View style={{ gap: spacing.md }}>
          <SectionHeader title={t("home.categories")} onSeeAll={() => router.push("/search")} />
          <FlatList
            horizontal
            data={categories.data}
            keyExtractor={(item) => item.id}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: screenPadding, gap: spacing.md }}
            renderItem={({ item }) => <CategoryTile category={item} />}
          />
        </View>
      ) : null}

      {/* Featured */}
      {featured.isLoading ? (
        <View style={{ gap: spacing.md }}>
          <SectionHeaderSkeleton />
          <ProductRowSkeleton cardWidth={cardWidth} />
        </View>
      ) : featuredItems.length > 0 ? (
        <View style={{ gap: spacing.md }}>
          <SectionHeader title={t("common.featured")} onSeeAll={() => router.push({ pathname: "/search", params: { featured: "1" } })} />
          <FlatList
            horizontal
            data={featuredItems}
            keyExtractor={(item) => item.id}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: screenPadding, gap: spacing.md }}
            renderItem={({ item }) => <ProductCard product={item} width={cardWidth} />}
          />
        </View>
      ) : null}

      <ProductRow large title={t("home.recentlyViewed")} products={signedIn ? recent.data : undefined} width={cardWidth} />

      {/* New arrivals */}
      <View style={{ gap: spacing.md }}>
        <SectionHeader title={t("home.newArrivals")} onSeeAll={() => router.push("/search")} />
        {newest.isLoading ? (
          <ProductGridSkeleton columnWidth={gridWidth} />
        ) : newest.data && newest.data.data.length === 0 ? (
          <EmptyState icon="storefront-outline" title={t("home.noProducts")} message={t("home.noProductsMessage")} />
        ) : (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.md, paddingHorizontal: screenPadding, rowGap: spacing.xl }}>
            {newest.data?.data.map((product) => (
              <ProductCard key={product.id} product={product} width={gridWidth} />
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

/**
 * The store's own logo from settings, or the bundled AG Market icon (same as the
 * web panel). The logo is swapped in place at the same URL, so it skips the disk
 * cache and is fetched fresh on each launch instead of showing an old copy.
 */
function StoreLogo({ uri }: { uri: string | null | undefined }) {
  const t = useT();
  const size = 44;
  if (uri) {
    return (
      <RemoteImage
        uri={uri}
        alt={t("home.storeLogo")}
        style={{ width: size, height: size, borderRadius: radius.md }}
        iconSize={18}
        contentFit="cover"
        cachePolicy="memory"
      />
    );
  }
  return (
    <Image
      source={require("@/assets/images/icon.png")}
      style={{ width: size, height: size, borderRadius: radius.md }}
      accessibilityLabel={t("home.storeLogo")}
    />
  );
}

function SectionHeader({ title, onSeeAll }: { title: string; onSeeAll?: () => void }) {
  const t = useT();
  return (
    <View style={{ paddingHorizontal: screenPadding, flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" }}>
      <Text variant="title">{title}</Text>
      {onSeeAll ? (
        <Pressable accessibilityRole="button" hitSlop={10} onPress={onSeeAll}>
          <Text variant="footnote" tone="muted" style={{ fontWeight: "600" }}>
            {t("common.seeAll")}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function CategoryTile({ category }: { category: Category }) {
  const t = useT();
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.plural("home.categoryLabel", category.productCount, { name: category.name })}
      onPress={() => router.push({ pathname: "/search", params: { category: category.slug } })}
      style={({ pressed }) => ({ width: 84, alignItems: "center", gap: spacing.sm, opacity: pressed ? 0.7 : 1 })}
    >
      {category.imageUrl ? (
        <RemoteImage uri={category.imageUrl} style={{ width: 72, height: 72, borderRadius: radius.full }} iconSize={22} />
      ) : (
        <View style={{ width: 72, height: 72, borderRadius: radius.full, backgroundColor: colors.accentSoft, alignItems: "center", justifyContent: "center" }}>
          <Text variant="title" tone="accent">
            {category.name.charAt(0).toUpperCase()}
          </Text>
        </View>
      )}
      <Text variant="caption" numberOfLines={1} style={{ textAlign: "center" }}>
        {category.name}
      </Text>
    </Pressable>
  );
}
