import Ionicons from "@expo/vector-icons/Ionicons";
import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import { ActionSheetIOS, ActivityIndicator, FlatList, Platform, Pressable, ScrollView, TextInput, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ProductCard } from "@/components/product/ProductCard";
import { FilterSheet } from "@/components/shop/FilterSheet";
import { SearchSuggestions } from "@/components/shop/SearchSuggestions";
import { Chip } from "@/components/ui/Bits";
import { Button } from "@/components/ui/Button";
import { ProductGridSkeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState, InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { radius, screenPadding, spacing, typography } from "@/constants/theme";
import { useRefreshControl } from "@/hooks/useRefreshControl";
import { useMoney } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { api, queryKeys } from "@/lib/api/store";
import type { Category } from "@/lib/api/types";
import { useI18n } from "@/lib/i18n";
import { activeCount, EMPTY_FILTERS, SORTS, toQuery, type ProductFilters } from "@/lib/productFilters";

const PAGE_SIZE = 20;

/** Flattens the category tree so subcategories can be found by slug. */
function flatten(categories: Category[]): Category[] {
  return categories.flatMap((category) => [category, ...flatten(category.children ?? [])]);
}

/** Filters implied by a link from Home (category tile, "See all", promotion banner). */
function filtersFromParams(params: { category?: string; featured?: string; brand?: string }): ProductFilters {
  return { ...EMPTY_FILTERS, categorySlug: params.category, featured: params.featured === "1", brandSlug: params.brand };
}

export default function SearchScreen() {
  const params = useLocalSearchParams<{ category?: string; featured?: string; brand?: string; focus?: string; q?: string }>();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const money = useMoney();
  const { t } = useI18n();
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const [text, setText] = useState(params.q ?? "");
  const [search, setSearch] = useState(params.q ?? "");
  const [filters, setFilters] = useState<ProductFilters>(() => filtersFromParams(params));
  const [sheetOpen, setSheetOpen] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  // Leaving the field hides the suggestions a moment later: on web it loses focus before a tap on one counts.
  const blurTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(blurTimer.current), []);

  // Follow links from Home: adopt new params as they arrive.
  const paramsKey = `${params.category ?? ""}|${params.featured ?? ""}|${params.brand ?? ""}|${params.q ?? ""}`;
  const [seenParams, setSeenParams] = useState(paramsKey);
  if (paramsKey !== seenParams) {
    setSeenParams(paramsKey);
    setFilters((current) => ({ ...filtersFromParams(params), sortIndex: current.sortIndex }));
    if (params.q !== undefined) {
      setText(params.q);
      setSearch(params.q);
    }
  }
  useEffect(() => {
    if (params.focus !== "1") return;
    const timer = setTimeout(() => inputRef.current?.focus(), 300);
    return () => clearTimeout(timer);
  }, [params.focus]);

  // Debounce typing so we don't query on every keystroke.
  useEffect(() => {
    const timer = setTimeout(() => setSearch(text.trim()), 350);
    return () => clearTimeout(timer);
  }, [text]);

  const categories = useQuery({ queryKey: queryKeys.categories, queryFn: api.catalog.categories });
  const brands = useQuery({ queryKey: ["brands"], queryFn: api.catalog.brands });
  const sort = SORTS[filters.sortIndex] ?? SORTS[0];
  const query = { ...toQuery(filters, search), pageSize: PAGE_SIZE };

  const products = useInfiniteQuery({
    queryKey: queryKeys.products(query),
    queryFn: ({ pageParam, signal }) => api.catalog.products({ ...query, page: pageParam }, signal),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.page < last.meta.totalPages ? last.meta.page + 1 : undefined),
    placeholderData: keepPreviousData,
  });

  // Categories and brands feed the filter chips and sheet, so a pull refreshes them too.
  const refreshControl = useRefreshControl(() => Promise.all([products.refetch(), categories.refetch(), brands.refetch()]));

  const items = products.data?.pages.flatMap((page) => page.data) ?? [];
  const total = products.data?.pages[0]?.meta.totalItems ?? 0;
  // Floored: two fractional widths plus the gap can round past the row width and wrap to one column.
  const columnWidth = Math.floor((width - screenPadding * 2 - spacing.md) / 2);
  const filterCount = activeCount(filters);
  const hasFilters = Boolean(search) || filterCount > 0;
  const update = (patch: Partial<ProductFilters>) => setFilters((current) => ({ ...current, ...patch }));

  const clearFilters = () => {
    setText("");
    setSearch("");
    setFilters((current) => ({ ...EMPTY_FILTERS, sortIndex: current.sortIndex }));
    router.setParams({ category: undefined, featured: undefined, brand: undefined, q: undefined, focus: undefined });
  };

  /** A category or brand picked from the suggestions replaces the typed text. */
  const openSuggestion = (patch: Partial<ProductFilters>) => {
    setSuggesting(false);
    setText("");
    setSearch("");
    setFilters((current) => ({ ...EMPTY_FILTERS, sortIndex: current.sortIndex, ...patch }));
    inputRef.current?.blur();
  };

  const chooseSort = () => {
    const labels = SORTS.map((option) => t(option.labelKey));
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: [...labels, t("common.cancel")], cancelButtonIndex: labels.length, title: t("shop.sortBy") },
        (index) => index < labels.length && update({ sortIndex: index }),
      );
    } else {
      // Android dialogs fit three buttons and browsers two; the filter sheet starts with the full list.
      setSheetOpen(true);
    }
  };

  // Removable chips describing each active filter.
  const categoryName = flatten(categories.data ?? []).find((item) => item.slug === filters.categorySlug)?.name;
  const brandNames = (brands.data ?? []).filter((brand) => filters.brandIds.includes(brand.id) || brand.slug === filters.brandSlug).map((brand) => brand.name);
  const priceLabel =
    filters.minPrice !== undefined && filters.maxPrice !== undefined
      ? `${money(filters.minPrice)} – ${money(filters.maxPrice)}`
      : filters.minPrice !== undefined
        ? t("shop.priceFrom", { amount: money(filters.minPrice) })
        : filters.maxPrice !== undefined
          ? t("shop.priceUpTo", { amount: money(filters.maxPrice) })
          : null;
  const activeChips = [
    filters.categorySlug ? { key: "category", label: categoryName ?? filters.categorySlug, clear: () => update({ categorySlug: undefined }) } : null,
    brandNames.length ? { key: "brand", label: brandNames.length > 2 ? t.plural("shop.brands", brandNames.length) : brandNames.join(", "), clear: () => update({ brandIds: [], brandSlug: undefined }) } : null,
    priceLabel ? { key: "price", label: priceLabel, clear: () => update({ minPrice: undefined, maxPrice: undefined }) } : null,
    filters.size ? { key: "size", label: `${t("shop.size")}: ${filters.size}`, clear: () => update({ size: undefined }) } : null,
    filters.color ? { key: "color", label: filters.color, clear: () => update({ color: undefined }) } : null,
    filters.minRating ? { key: "rating", label: t("shop.ratingUp", { rating: filters.minRating }), clear: () => update({ minRating: undefined }) } : null,
    filters.featured ? { key: "featured", label: t("common.featured"), clear: () => update({ featured: false }) } : null,
  ].filter((chip) => chip !== null);

  const header = (
    <View style={{ gap: spacing.md, paddingBottom: spacing.md }}>
      <View
        style={{
          marginHorizontal: screenPadding,
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.sm,
          height: 48,
          paddingHorizontal: spacing.lg,
          borderRadius: radius.full,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
        }}
      >
        <Ionicons name="search" size={18} color={colors.textSubtle} />
        <TextInput
          ref={inputRef}
          value={text}
          onChangeText={(value) => (setText(value), setSuggesting(true))}
          onFocus={() => clearTimeout(blurTimer.current)}
          onBlur={() => {
            blurTimer.current = setTimeout(() => setSuggesting(false), 200);
          }}
          placeholder={t("shop.searchProducts")}
          placeholderTextColor={colors.textSubtle}
          returnKeyType="search"
          autoCorrect={false}
          onSubmitEditing={() => (setSearch(text.trim()), setSuggesting(false))}
          style={[typography.body, { flex: 1, color: colors.text }]}
          accessibilityLabel={t("shop.searchProducts")}
        />
        {text ? (
          <Pressable accessibilityRole="button" accessibilityLabel={t("shop.clearSearch")} hitSlop={10} onPress={() => setText("")}>
            <Ionicons name="close-circle" size={18} color={colors.textSubtle} />
          </Pressable>
        ) : null}
      </View>

      {suggesting && text.trim() ? (
        <SearchSuggestions
          search={search}
          onCategory={(categorySlug) => openSuggestion({ categorySlug })}
          onBrand={(brandSlug) => openSuggestion({ brandSlug })}
          onClose={() => setSuggesting(false)}
        />
      ) : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: screenPadding, gap: spacing.sm }}>
        <Chip label={filterCount ? t("shop.filtersCount", { count: filterCount }) : t("shop.filters")} icon="options-outline" selected={filterCount > 0} onPress={() => setSheetOpen(true)} />
        <Chip label={t(sort.labelKey)} icon="swap-vertical" onPress={chooseSort} />
        <Chip label={t("common.inStock")} selected={filters.inStock} onPress={() => update({ inStock: !filters.inStock })} />
        <Chip label={t("common.onSale")} selected={filters.onSale} onPress={() => update({ onSale: !filters.onSale })} />
        {activeChips.map((chip) => (
          <Chip key={chip.key} label={chip.label} icon="close" selected onPress={chip.clear} />
        ))}
      </ScrollView>

      {products.data ? (
        <View style={{ paddingHorizontal: screenPadding, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text variant="footnote" tone="muted">
            {t.plural("shop.productCount", total)}
          </Text>
          {products.isFetching && !products.isFetchingNextPage ? <ActivityIndicator size="small" color={colors.textSubtle} /> : null}
        </View>
      ) : null}

      {products.error && products.data ? (
        <View style={{ paddingHorizontal: screenPadding }}>
          <InlineNotice message={t("shop.refreshFailed")} onPress={() => products.refetch()} actionLabel={t("common.retry")} />
        </View>
      ) : null}
    </View>
  );

  return (
    <>
      {/* The list must stay the first child: iOS native tabs only inset the first scroll view
          in the first-child chain for the tab bar, so the sheet goes after it. */}
      <FlatList
        // Explicit, not left to native tabs: iOS insets the list for the header and the floating tab bar.
        contentInsetAdjustmentBehavior="automatic"
        data={items}
        keyExtractor={(item) => item.id}
        numColumns={2}
        // Rows are two tall cards: render a few at a time instead of the default 10/21-screen window.
        initialNumToRender={6}
        maxToRenderPerBatch={6}
        windowSize={7}
        ListHeaderComponent={header}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        columnWrapperStyle={{ gap: spacing.md, paddingHorizontal: screenPadding }}
        contentContainerStyle={{ paddingTop: spacing.sm, paddingBottom: spacing.xxl, gap: spacing.xl, flexGrow: 1 }}
        renderItem={({ item }) => <ProductCard product={item} width={columnWidth} />}
        onEndReachedThreshold={0.5}
        onEndReached={() => {
          if (products.hasNextPage && !products.isFetchingNextPage) void products.fetchNextPage();
        }}
        refreshControl={refreshControl}
        ListFooterComponent={products.isFetchingNextPage ? <ActivityIndicator style={{ marginTop: spacing.lg }} color={colors.textSubtle} /> : undefined}
        ListEmptyComponent={
          // The list runs under the floating tab bar on iOS; this pads by that overlap so the state centers in view.
          products.isLoading ? (
            <ProductGridSkeleton count={6} columnWidth={columnWidth} />
          ) : (
          <SafeAreaView edges={["bottom"]} style={{ flex: 1 }}>
            {products.error ? (
              <ErrorState error={products.error} onRetry={() => products.refetch()} />
            ) : (
              <EmptyState
                icon="search-outline"
                title={hasFilters ? t("shop.noMatches") : t("shop.noProducts")}
                message={hasFilters ? t("shop.noMatchesMessage") : t("shop.noProductsMessage")}
                action={hasFilters ? <Button title={t("shop.clearFilters")} variant="outline" size="sm" onPress={clearFilters} /> : undefined}
              />
            )}
          </SafeAreaView>
          )
        }
      />
      <FilterSheet
        visible={sheetOpen}
        initial={filters}
        search={search}
        categories={categories.data ?? []}
        brands={brands.data ?? []}
        onClose={() => setSheetOpen(false)}
        onApply={(next) => {
          setFilters(next);
          setSheetOpen(false);
        }}
      />
    </>
  );
}
