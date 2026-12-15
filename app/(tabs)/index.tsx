import Ionicons from "@expo/vector-icons/Ionicons";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { FlatList, Pressable, RefreshControl, ScrollView, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ProductCard } from "@/components/product/ProductCard";
import { IconButton } from "@/components/ui/Button";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { EmptyState, ErrorState, InlineNotice, LoadingState } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { radius, screenPadding, spacing } from "@/constants/theme";
import { useStoreConfig } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { api, queryKeys } from "@/lib/api/store";
import type { Category } from "@/lib/api/types";
import { useAuth } from "@/providers/AuthProvider";

const FEATURED = { featured: true, pageSize: 10 } as const;
const NEWEST = { sortField: "newest", sortDirection: "desc", pageSize: 10 } as const;

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const { customer } = useAuth();
  const config = useStoreConfig();
  const categories = useQuery({ queryKey: queryKeys.categories, queryFn: api.catalog.categories });
  const featured = useQuery({ queryKey: queryKeys.products(FEATURED), queryFn: () => api.catalog.products(FEATURED) });
  const newest = useQuery({ queryKey: queryKeys.products(NEWEST), queryFn: () => api.catalog.products(NEWEST) });

  const refreshing = categories.isRefetching || featured.isRefetching || newest.isRefetching;
  const refresh = () => {
    void config.refetch();
    void categories.refetch();
    void featured.refetch();
    void newest.refetch();
  };

  const cardWidth = Math.min(200, (width - screenPadding * 2 - spacing.md) / 2.2);
  const gridWidth = (width - screenPadding * 2 - spacing.md) / 2;
  const firstName = customer?.name.split(" ")[0];
  const featuredItems = featured.data?.data ?? [];

  if (newest.data === undefined && newest.error && !featured.data) {
    return <ErrorState error={newest.error} onRetry={refresh} style={{ paddingTop: insets.top }} />;
  }

  return (
    <ScrollView
      contentContainerStyle={{ paddingTop: insets.top + spacing.sm, paddingBottom: spacing.xxl, gap: spacing.xl }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.textMuted} />}
    >
      {/* Header */}
      <View style={{ paddingHorizontal: screenPadding, flexDirection: "row", alignItems: "center", gap: spacing.md }}>
        <View style={{ flex: 1 }}>
          <Text variant="subhead" tone="muted">
            {firstName ? `Hi, ${firstName}` : "Welcome"}
          </Text>
          <Text variant="display" numberOfLines={1}>
            {config.data?.storeName ?? "Shop"}
          </Text>
        </View>
        {customer ? (
          <IconButton icon="notifications-outline" label="Notifications" onPress={() => router.push("/notifications")} filled />
        ) : null}
      </View>

      {/* Search entry */}
      <Pressable
        accessibilityRole="search"
        accessibilityLabel="Search products"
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
        <Text tone="subtle">Search products, brands…</Text>
      </Pressable>

      {newest.error && newest.data ? (
        <View style={{ paddingHorizontal: screenPadding }}>
          <InlineNotice message="Couldn't refresh. Showing saved results." onPress={refresh} actionLabel="Retry" />
        </View>
      ) : null}

      {/* Categories */}
      {categories.data && categories.data.length > 0 ? (
        <View style={{ gap: spacing.md }}>
          <SectionHeader title="Categories" onSeeAll={() => router.push("/search")} />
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
      {featuredItems.length > 0 ? (
        <View style={{ gap: spacing.md }}>
          <SectionHeader title="Featured" onSeeAll={() => router.push({ pathname: "/search", params: { featured: "1" } })} />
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

      {/* New arrivals */}
      <View style={{ gap: spacing.md }}>
        <SectionHeader title="New arrivals" onSeeAll={() => router.push("/search")} />
        {newest.isLoading ? (
          <LoadingState />
        ) : newest.data && newest.data.data.length === 0 ? (
          <EmptyState icon="storefront-outline" title="No products yet" message="New products will show up here as soon as they're added." />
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

function SectionHeader({ title, onSeeAll }: { title: string; onSeeAll?: () => void }) {
  return (
    <View style={{ paddingHorizontal: screenPadding, flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" }}>
      <Text variant="title">{title}</Text>
      {onSeeAll ? (
        <Pressable accessibilityRole="button" hitSlop={10} onPress={onSeeAll}>
          <Text variant="footnote" tone="muted" style={{ fontWeight: "600" }}>
            See all
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function CategoryTile({ category }: { category: Category }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${category.name}, ${category.productCount} products`}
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
