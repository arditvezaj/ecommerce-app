import Ionicons from "@expo/vector-icons/Ionicons";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState, type ComponentProps, type ReactNode } from "react";
import { Modal, Platform, Pressable, ScrollView, Switch, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Chip } from "@/components/ui/Bits";
import { Button } from "@/components/ui/Button";
import { InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { KeyboardAvoider, keyboardScrollProps } from "@/components/ui/KeyboardAvoider";
import { radius, screenPadding, shadows, spacing, typography } from "@/constants/theme";
import { useStoreConfig } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { api, queryKeys } from "@/lib/api/store";
import type { Brand, Category } from "@/lib/api/types";
import { useT } from "@/lib/i18n";
import { swatchColors } from "@/lib/optionSwatch";
import { EMPTY_FILTERS, PRICE_PRESETS, RATINGS, SORTS, sortSizes, toQuery, type ProductFilters } from "@/lib/productFilters";

/**
 * Full filter view for the Shop screen. Edits a draft; nothing changes on the
 * Shop screen until "Show N products" is pressed.
 */
export function FilterSheet({
  visible,
  initial,
  search,
  categories,
  brands,
  onClose,
  onApply,
}: {
  visible: boolean;
  initial: ProductFilters;
  search: string;
  categories: Category[];
  brands: Brand[];
  onClose: () => void;
  onApply: (filters: ProductFilters) => void;
}) {
  return (
    <Modal visible={visible} animationType="slide" presentationStyle={Platform.OS === "ios" ? "pageSheet" : "fullScreen"} onRequestClose={onClose}>
      {visible ? <SheetBody initial={initial} search={search} categories={categories} brands={brands} onClose={onClose} onApply={onApply} /> : null}
    </Modal>
  );
}

function SheetBody({
  initial,
  search,
  categories,
  brands,
  onClose,
  onApply,
}: {
  initial: ProductFilters;
  search: string;
  categories: Category[];
  brands: Brand[];
  onClose: () => void;
  onApply: (filters: ProductFilters) => void;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const currency = useStoreConfig().data?.currency ?? "EUR";
  const t = useT();

  // A brand picked from a banner arrives as a slug; turn it into a selection here.
  const [draft, setDraft] = useState<ProductFilters>(() => {
    const fromSlug = initial.brandSlug ? brands.find((brand) => brand.slug === initial.brandSlug) : undefined;
    return fromSlug ? { ...initial, brandSlug: undefined, brandIds: [...new Set([...initial.brandIds, fromSlug.id])] } : initial;
  });
  const [minText, setMinText] = useState(draft.minPrice?.toString() ?? "");
  const [maxText, setMaxText] = useState(draft.maxPrice?.toString() ?? "");

  const update = (patch: Partial<ProductFilters>) => setDraft((current) => ({ ...current, ...patch }));
  const setPrice = (min: number | undefined, max: number | undefined) => {
    update({ minPrice: min, maxPrice: max });
    setMinText(min?.toString() ?? "");
    setMaxText(max?.toString() ?? "");
  };
  const parsePrice = (text: string) => {
    const value = Number(text.replace(",", "."));
    return text.trim() && Number.isFinite(value) && value >= 0 ? value : undefined;
  };

  // Live result count for the draft, so the button can say how many products match.
  const countQuery = { ...toQuery(draft, search), pageSize: 1 };
  const count = useQuery({
    queryKey: queryKeys.products(countQuery),
    queryFn: ({ signal }) => api.catalog.products(countQuery, signal),
    placeholderData: keepPreviousData,
  });
  const total = count.data?.meta.totalItems;

  // Sizes, colors and prices found in the chosen category. A choice made before switching category stays listed, so it can be undone.
  const facets = useQuery({ queryKey: queryKeys.filters(draft.categorySlug), queryFn: () => api.catalog.filters(draft.categorySlug), placeholderData: keepPreviousData });
  const withChosen = (values: string[] = [], chosen?: string) => (chosen && !values.includes(chosen) ? [...values, chosen] : values);
  const sizes = sortSizes(withChosen(facets.data?.sizes, draft.size));
  const colorNames = withChosen(facets.data?.colors, draft.color);
  const cheapest = facets.data?.minPrice ?? 0;
  const dearest = facets.data?.maxPrice || Infinity;
  const presets = PRICE_PRESETS.filter((preset) => (draft.minPrice === preset.min && draft.maxPrice === preset.max) || ((preset.max ?? Infinity) >= cheapest && (preset.min ?? 0) <= dearest));

  const priceInvalid = draft.minPrice !== undefined && draft.maxPrice !== undefined && draft.minPrice > draft.maxPrice;
  const selectedParent = categories.find((item) => item.slug === draft.categorySlug || item.children?.some((child) => child.slug === draft.categorySlug));

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: screenPadding,
          paddingTop: Platform.OS === "ios" ? spacing.lg : insets.top + spacing.md,
          paddingBottom: spacing.md,
          borderBottomWidth: 0.5,
          borderBottomColor: colors.border,
        }}
      >
        <Pressable accessibilityRole="button" accessibilityLabel={t("shop.closeFilters")} hitSlop={12} onPress={onClose}>
          <Ionicons name="close" size={24} color={colors.text} />
        </Pressable>
        <Text variant="headline">{t("shop.filters")}</Text>
        <Pressable accessibilityRole="button" hitSlop={12} onPress={() => (setDraft({ ...EMPTY_FILTERS, sortIndex: draft.sortIndex }), setMinText(""), setMaxText(""))}>
          <Text variant="subhead" tone="accent" style={{ fontWeight: "600" }}>
            {t("common.reset")}
          </Text>
        </Pressable>
      </View>

      <KeyboardAvoider>
        <ScrollView contentContainerStyle={{ padding: screenPadding, gap: spacing.xl, paddingBottom: spacing.xxl }} {...keyboardScrollProps}>
          <FilterSection title={t("shop.sortBy")}>
            <View style={{ borderRadius: radius.lg, backgroundColor: colors.surface, overflow: "hidden" }}>
              {SORTS.map((option, index) => (
                <Pressable
                  key={option.labelKey}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: draft.sortIndex === index }}
                  onPress={() => update({ sortIndex: index })}
                  style={({ pressed }) => ({
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    paddingHorizontal: spacing.lg,
                    paddingVertical: spacing.md,
                    borderTopWidth: index ? 0.5 : 0,
                    borderTopColor: colors.border,
                    opacity: pressed ? 0.7 : 1,
                  })}
                >
                  <Text>{t(option.labelKey)}</Text>
                  {draft.sortIndex === index ? <Ionicons name="checkmark" size={18} color={colors.accent} /> : null}
                </Pressable>
              ))}
            </View>
          </FilterSection>

          <FilterSection title={t("shop.price", { currency })}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
              {presets.map((preset) => {
                const selected = draft.minPrice === preset.min && draft.maxPrice === preset.max;
                const label = t(preset.labelKey, { min: preset.min ?? "", max: preset.max ?? "" });
                return <Chip key={label} label={label} selected={selected} onPress={() => (selected ? setPrice(undefined, undefined) : setPrice(preset.min, preset.max))} />;
              })}
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
              <PriceInput
                label={t("shop.min")}
                accessibilityLabel={t("shop.minPrice")}
                placeholder={facets.data?.maxPrice ? String(Math.floor(cheapest)) : t("shop.anyPrice")}
                value={minText}
                onChange={(text) => (setMinText(text), update({ minPrice: parsePrice(text) }))}
              />
              <View style={{ width: 12, height: 1, backgroundColor: colors.textSubtle }} />
              <PriceInput
                label={t("shop.max")}
                accessibilityLabel={t("shop.maxPrice")}
                placeholder={facets.data?.maxPrice ? String(Math.ceil(facets.data.maxPrice)) : t("shop.anyPrice")}
                value={maxText}
                onChange={(text) => (setMaxText(text), update({ maxPrice: parsePrice(text) }))}
              />
            </View>
            {priceInvalid ? (
              <Text variant="footnote" tone="danger">
                {t("shop.priceInvalid")}
              </Text>
            ) : null}
          </FilterSection>

          {categories.length > 0 ? (
            <FilterSection title={t("shop.category")}>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
                <Chip label={t("shop.all")} selected={!draft.categorySlug} onPress={() => update({ categorySlug: undefined })} />
                {categories.map((item) => (
                  <Chip
                    key={item.id}
                    label={item.name}
                    selected={selectedParent?.id === item.id}
                    onPress={() => update({ categorySlug: selectedParent?.id === item.id ? undefined : item.slug })}
                  />
                ))}
              </View>
              {selectedParent?.children?.length ? (
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, paddingLeft: spacing.md, borderLeftWidth: 2, borderLeftColor: colors.border }}>
                  <Chip label={t("shop.allIn", { name: selectedParent.name })} selected={draft.categorySlug === selectedParent.slug} onPress={() => update({ categorySlug: selectedParent.slug })} />
                  {selectedParent.children.map((child) => (
                    <Chip key={child.id} label={child.name} selected={draft.categorySlug === child.slug} onPress={() => update({ categorySlug: child.slug })} />
                  ))}
                </View>
              ) : null}
            </FilterSection>
          ) : null}

          {brands.length > 0 ? (
            <FilterSection title={t("shop.brand")} hint={draft.brandIds.length > 1 ? t.plural("shop.selected", draft.brandIds.length) : undefined}>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
                {brands.map((brand) => {
                  const selected = draft.brandIds.includes(brand.id);
                  return (
                    <Chip
                      key={brand.id}
                      label={`${brand.name} (${brand.productCount})`}
                      selected={selected}
                      onPress={() => update({ brandSlug: undefined, brandIds: selected ? draft.brandIds.filter((id) => id !== brand.id) : [...draft.brandIds, brand.id] })}
                    />
                  );
                })}
              </View>
            </FilterSection>
          ) : null}

          {facets.error ? <InlineNotice message={t("shop.facetsFailed")} actionLabel={t("common.retry")} onPress={() => void facets.refetch()} /> : null}
          {sizes.length > 0 ? (
            <FilterSection title={t("shop.size")}>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
                {sizes.map((size) => (
                  <Chip key={size} label={size} selected={draft.size === size} onPress={() => update({ size: draft.size === size ? undefined : size })} />
                ))}
              </View>
            </FilterSection>
          ) : null}
          {colorNames.length > 0 ? (
            <FilterSection title={t("shop.color")}>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
                {colorNames.map((color) => (
                  <Chip key={color} label={color} swatch={swatchColors(color)} selected={draft.color === color} onPress={() => update({ color: draft.color === color ? undefined : color })} />
                ))}
              </View>
            </FilterSection>
          ) : null}

          <FilterSection title={t("shop.rating")}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
              {RATINGS.map((rating) => (
                <Chip key={rating} icon="star" label={t("shop.ratingUp", { rating })} selected={draft.minRating === rating} onPress={() => update({ minRating: draft.minRating === rating ? undefined : rating })} />
              ))}
            </View>
          </FilterSection>

          <FilterSection title={t("shop.availability")}>
            <View style={{ borderRadius: radius.lg, backgroundColor: colors.surface, overflow: "hidden" }}>
              <ToggleRow icon="cube-outline" label={t("shop.inStockOnly")} value={draft.inStock} onChange={(value) => update({ inStock: value })} />
              <ToggleRow icon="pricetag-outline" label={t("common.onSale")} value={draft.onSale} onChange={(value) => update({ onSale: value })} divider />
              <ToggleRow icon="star-outline" label={t("common.featured")} value={draft.featured} onChange={(value) => update({ featured: value })} divider />
            </View>
          </FilterSection>
        </ScrollView>

        {/* Apply */}
        <View style={{ padding: screenPadding, paddingBottom: insets.bottom + spacing.md, backgroundColor: colors.surface, boxShadow: shadows.bar }}>
          <Button
            title={total === undefined ? t("shop.showProducts") : total === 0 ? t("shop.noMatchingProducts") : t.plural("shop.showCount", total)}
            size="lg"
            fullWidth
            disabled={priceInvalid || total === 0}
            loading={count.isFetching && total === undefined}
            onPress={() => onApply(draft)}
          />
        </View>
      </KeyboardAvoider>
    </View>
  );
}

function FilterSection({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <View style={{ gap: spacing.md }}>
      <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" }}>
        <Text variant="headline">{title}</Text>
        {hint ? (
          <Text variant="footnote" tone="muted">
            {hint}
          </Text>
        ) : null}
      </View>
      {children}
    </View>
  );
}

function PriceInput({
  label,
  accessibilityLabel,
  placeholder,
  value,
  onChange,
}: {
  label: string;
  accessibilityLabel: string;
  placeholder: string;
  value: string;
  onChange: (text: string) => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: spacing.sm, height: 48, paddingHorizontal: spacing.lg, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
      <Text variant="footnote" tone="subtle">
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={(text) => onChange(text.replace(/[^0-9.,]/g, ""))}
        keyboardType="decimal-pad"
        placeholder={placeholder}
        placeholderTextColor={colors.textSubtle}
        accessibilityLabel={accessibilityLabel}
        style={[typography.body, { flex: 1, color: colors.text }]}
      />
    </View>
  );
}

function ToggleRow({ icon, label, value, onChange, divider }: { icon: ComponentProps<typeof Ionicons>["name"]; label: string; value: boolean; onChange: (value: boolean) => void; divider?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, minHeight: 52, borderTopWidth: divider ? 0.5 : 0, borderTopColor: colors.border }}>
      <Ionicons name={icon} size={20} color={colors.textMuted} />
      <Text style={{ flex: 1 }}>{label}</Text>
      <Switch value={value} onValueChange={onChange} accessibilityLabel={label} trackColor={{ true: colors.accent, false: colors.surfaceMuted }} />
    </View>
  );
}
