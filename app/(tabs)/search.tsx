import Ionicons from "@expo/vector-icons/Ionicons";
import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import { ActionSheetIOS, ActivityIndicator, Alert, FlatList, Platform, Pressable, RefreshControl, ScrollView, TextInput, useWindowDimensions, View } from "react-native";

import { ProductCard } from "@/components/product/ProductCard";
import { Chip } from "@/components/ui/Bits";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState, InlineNotice, LoadingState } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { radius, screenPadding, spacing, typography } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { api, queryKeys } from "@/lib/api/store";
import type { Category, ProductQuery } from "@/lib/api/types";

const SORTS = [
  { label: "Newest", sortField: "newest", sortDirection: "desc" },
  { label: "Price: low to high", sortField: "price", sortDirection: "asc" },
  { label: "Price: high to low", sortField: "price", sortDirection: "desc" },
  { label: "Name: A–Z", sortField: "name", sortDirection: "asc" },
] as const;

const PAGE_SIZE = 20;

/** Flattens the category tree so subcategories can be picked too. */
function flatten(categories: Category[], depth = 0): (Category & { depth: number })[] {
  return categories.flatMap((category) => [{ ...category, depth }, ...flatten(category.children ?? [], depth + 1)]);
}

export default function SearchScreen() {
  const params = useLocalSearchParams<{ category?: string; featured?: string; focus?: string; q?: string }>();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const [text, setText] = useState(params.q ?? "");
  const [search, setSearch] = useState(params.q ?? "");
  const [category, setCategory] = useState<string | undefined>(params.category);
  const [featured, setFeatured] = useState(params.featured === "1");
  const [inStock, setInStock] = useState(false);
  const [sortIndex, setSortIndex] = useState(0);

  // Follow links from Home ("See all", category tiles): adopt new params as they arrive.
  const paramsKey = `${params.category ?? ""}|${params.featured ?? ""}`;
  const [seenParams, setSeenParams] = useState(paramsKey);
  if (paramsKey !== seenParams) {
    setSeenParams(paramsKey);
    setCategory(params.category);
    setFeatured(params.featured === "1");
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
  const sort = SORTS[sortIndex];
  const filters: ProductQuery = {
    search: search || undefined,
    categorySlug: category,
    featured: featured || undefined,
    inStock: inStock || undefined,
    sortField: sort.sortField,
    sortDirection: sort.sortDirection,
    pageSize: PAGE_SIZE,
  };

  const products = useInfiniteQuery({
    queryKey: queryKeys.products(filters),
    queryFn: ({ pageParam, signal }) => api.catalog.products({ ...filters, page: pageParam }, signal),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.page < last.meta.totalPages ? last.meta.page + 1 : undefined),
    placeholderData: keepPreviousData,
  });

  const items = products.data?.pages.flatMap((page) => page.data) ?? [];
  const total = products.data?.pages[0]?.meta.totalItems ?? 0;
  const columnWidth = (width - screenPadding * 2 - spacing.md) / 2;
  const hasFilters = Boolean(search || category || featured || inStock);

  const clearFilters = () => {
    setText("");
    setSearch("");
    setCategory(undefined);
    setFeatured(false);
    setInStock(false);
    router.setParams({ category: undefined, featured: undefined, q: undefined, focus: undefined });
  };

  const chooseSort = () => {
    const labels = SORTS.map((option) => option.label);
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: [...labels, "Cancel"], cancelButtonIndex: labels.length, title: "Sort by" },
        (index) => index < labels.length && setSortIndex(index),
      );
    } else {
      Alert.alert("Sort by", undefined, [
        ...labels.map((label, index) => ({ text: label, onPress: () => setSortIndex(index) })),
        { text: "Cancel", style: "cancel" as const },
      ]);
    }
  };

  const flatCategories = flatten(categories.data ?? []);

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
          onChangeText={setText}
          placeholder="Search products"
          placeholderTextColor={colors.textSubtle}
          returnKeyType="search"
          autoCorrect={false}
          onSubmitEditing={() => setSearch(text.trim())}
          style={[typography.body, { flex: 1, color: colors.text }]}
          accessibilityLabel="Search products"
        />
        {text ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={10} onPress={() => setText("")}>
            <Ionicons name="close-circle" size={18} color={colors.textSubtle} />
          </Pressable>
        ) : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: screenPadding, gap: spacing.sm }}>
        <Chip label={sort.label} icon="swap-vertical" onPress={chooseSort} />
        <Chip label="In stock" selected={inStock} onPress={() => setInStock((value) => !value)} />
        <Chip label="Featured" selected={featured} onPress={() => setFeatured((value) => !value)} />
        <Chip label="All" selected={!category} onPress={() => setCategory(undefined)} />
        {flatCategories.map((item) => (
          <Chip
            key={item.id}
            label={item.depth ? `· ${item.name}` : item.name}
            selected={category === item.slug}
            onPress={() => setCategory(category === item.slug ? undefined : item.slug)}
          />
        ))}
      </ScrollView>

      {products.data ? (
        <View style={{ paddingHorizontal: screenPadding, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text variant="footnote" tone="muted">
            {total} {total === 1 ? "product" : "products"}
          </Text>
          {products.isFetching && !products.isFetchingNextPage ? <ActivityIndicator size="small" color={colors.textSubtle} /> : null}
        </View>
      ) : null}

      {products.error && products.data ? (
        <View style={{ paddingHorizontal: screenPadding }}>
          <InlineNotice message="Couldn't refresh results." onPress={() => products.refetch()} actionLabel="Retry" />
        </View>
      ) : null}
    </View>
  );

  return (
    <FlatList
      data={items}
      keyExtractor={(item) => item.id}
      numColumns={2}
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
      refreshControl={<RefreshControl refreshing={products.isRefetching && !products.isFetchingNextPage} onRefresh={() => void products.refetch()} tintColor={colors.textMuted} />}
      ListFooterComponent={products.isFetchingNextPage ? <ActivityIndicator style={{ marginTop: spacing.lg }} color={colors.textSubtle} /> : undefined}
      ListEmptyComponent={
        products.isLoading ? (
          <LoadingState />
        ) : products.error ? (
          <ErrorState error={products.error} onRetry={() => products.refetch()} />
        ) : (
          <EmptyState
            icon="search-outline"
            title={hasFilters ? "No matches" : "No products yet"}
            message={hasFilters ? "Try a different search or remove some filters." : "Check back soon for new arrivals."}
            action={hasFilters ? <Button title="Clear filters" variant="outline" size="sm" onPress={clearFilters} /> : undefined}
          />
        )
      }
    />
  );
}
