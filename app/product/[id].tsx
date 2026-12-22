import Ionicons from "@expo/vector-icons/Ionicons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import { AccessibilityInfo, Keyboard, Platform, Pressable, ScrollView, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AlertButtons } from "@/components/product/AlertButtons";
import { ProductRow } from "@/components/product/ProductRow";
import { ReviewExtras } from "@/components/reviews/ReviewExtras";
import { Chip, Price, QuantityStepper, Stars } from "@/components/ui/Bits";
import { Button, IconButton } from "@/components/ui/Button";
import { KeyboardAvoider, keyboardScrollProps } from "@/components/ui/KeyboardAvoider";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { Bone, ProductDetailSkeleton, SkeletonPulse } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { radius, screenPadding, shadows, spacing } from "@/constants/theme";
import { useRefreshControl } from "@/hooks/useRefreshControl";
import { useFormatDate } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { useWishlist } from "@/hooks/useWishlist";
import { showAlert } from "@/lib/alert";
import { errorMessage } from "@/lib/api/client";
import { api, queryKeys } from "@/lib/api/store";
import type { ProductDetail, ProductVariant } from "@/lib/api/types";
import { useT } from "@/lib/i18n";
import { optionKind, swatchColors } from "@/lib/optionSwatch";
import { useAuth } from "@/providers/AuthProvider";
import { useCart } from "@/providers/CartProvider";

/** Option groups (e.g. size, color) shared by the product's variants. */
function optionGroups(variants: ProductVariant[]) {
  const groups = new Map<string, string[]>();
  for (const variant of variants) {
    for (const [key, value] of Object.entries(variant.options ?? {})) {
      if (typeof value !== "string") continue;
      const values = groups.get(key) ?? [];
      if (!values.includes(value)) values.push(value);
      groups.set(key, values);
    }
  }
  return [...groups.entries()];
}

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const product = useQuery({ queryKey: queryKeys.product(id), queryFn: () => api.catalog.product(id) });

  // Goes into "Recently viewed", kept on the account. Nothing to tell the customer if it fails.
  const signedIn = useAuth().status === "signedIn";
  const queryClient = useQueryClient();
  const viewedId = product.data?.id;
  useEffect(() => {
    if (!signedIn || !viewedId) return;
    api.recentlyViewed.add(viewedId).then(
      () => queryClient.invalidateQueries({ queryKey: queryKeys.recentlyViewed }),
      () => undefined,
    );
  }, [signedIn, viewedId, queryClient]);

  if (product.data === undefined) {
    return product.error ? <ErrorState error={product.error} onRetry={() => product.refetch()} /> : <ProductDetailSkeleton />;
  }
  return <ProductView product={product.data} onRefresh={() => product.refetch()} />;
}

function ProductView({ product, onRefresh }: { product: ProductDetail; onRefresh: () => Promise<unknown> }) {
  const { colors } = useTheme();
  const t = useT();
  const formatDate = useFormatDate();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const wishlist = useWishlist();
  const cart = useCart();
  const { status } = useAuth();
  const saved = wishlist.isSaved(product.id);

  const groups = optionGroups(product.variants);
  const useOptionGroups = groups.length > 0 && product.variants.every((variant) => groups.every(([key]) => typeof variant.options?.[key] === "string"));
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [pickedVariantId, setVariantId] = useState<string | null>(product.variants.length === 1 ? product.variants[0].id : null);
  const [quantity, setQuantity] = useState(1);
  // Set when "Add to cart" is pressed too early; the messages go away as options get chosen.
  const [showMissing, setShowMissing] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const infoY = useRef(0);
  const optionsY = useRef(0);
  const [adding, setAdding] = useState(false);
  // `added` shows a short "Added" confirmation; `inCart` keeps "View cart" around afterwards.
  const [added, setAdded] = useState(false);
  const [inCart, setInCart] = useState(false);
  const addedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(addedTimer.current), []);
  const [page, setPage] = useState(0);

  // With option groups (size, color…) the variant follows from the chosen options.
  const variantId = useOptionGroups
    ? (product.variants.find((item) => groups.every(([key]) => item.options?.[key] === selectedOptions[key]))?.id ?? null)
    : pickedVariantId;

  const variant = product.variants.find((item) => item.id === variantId) ?? null;
  const needsVariant = product.variants.length > 0;
  const missingOptions = useOptionGroups ? groups.map(([key]) => key).filter((key) => !selectedOptions[key]) : [];
  // Everything is chosen, but no variant has these options together.
  const unavailable = useOptionGroups && !variant && missingOptions.length === 0;
  const inStock = variant ? variant.inStock : needsVariant ? product.variants.some((item) => item.inStock) : product.inStock;
  const stock = variant ? variant.stockQuantity : product.stockQuantity;
  const maxQuantity = Math.max(1, Math.min(stock > 0 ? stock : 99, 99));
  const price = variant?.price ?? product.price;
  const basePrice = variant ? (variant.price < product.basePrice ? product.basePrice : undefined) : product.basePrice;
  const images = product.images.length ? product.images : [{ id: "placeholder", url: "", alt: product.name }];

  const reviews = useQuery({
    queryKey: [...queryKeys.reviews(product.id), "preview"],
    queryFn: () => api.catalog.reviews(product.id, 1, 3),
  });
  const boughtTogether = useQuery({ queryKey: queryKeys.boughtTogether(product.id), queryFn: () => api.catalog.boughtTogether(product.id), staleTime: 10 * 60_000 });
  // Price, stock and reviews change while the page is open; a pull brings them up to date.
  const refreshControl = useRefreshControl(() => Promise.all([onRefresh(), reviews.refetch()]));

  const optionLabel = (key: string) => {
    const kind = optionKind(key);
    return kind === "other" ? key : t(`product.${kind}`);
  };
  const requiredMessage = (key?: string) => {
    const kind = key ? optionKind(key) : "other";
    return t(kind === "size" ? "product.sizeRequired" : kind === "color" ? "product.colorRequired" : "product.optionRequired");
  };
  /** Button text naming the next option to pick, e.g. "Select a size". */
  const selectPrompt = () => {
    const key = missingOptions[0];
    if (!key) return t("product.selectOption");
    const kind = optionKind(key);
    return kind === "size" ? t("product.selectSize") : kind === "color" ? t("product.selectColor") : t("product.selectNamed", { name: key });
  };

  const addToCart = async () => {
    Keyboard.dismiss();
    if (needsVariant && !variant) {
      setShowMissing(true);
      // The options can be off screen; bring them just below the floating header buttons.
      scrollRef.current?.scrollTo({ y: Math.max(0, infoY.current + optionsY.current - insets.top - 64), animated: true });
      if (Platform.OS !== "web") {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        AccessibilityInfo.announceForAccessibility(requiredMessage(missingOptions[0]));
      }
      return;
    }
    setAdding(true);
    try {
      await cart.add(product.id, variant?.id ?? null, Math.min(quantity, maxQuantity));
      if (Platform.OS !== "web") void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setQuantity(1);
      setShowMissing(false);
      setAdded(true);
      setInCart(true);
      clearTimeout(addedTimer.current);
      addedTimer.current = setTimeout(() => setAdded(false), 2000);
    } catch (error) {
      showAlert(t("product.addFailed"), errorMessage(error));
    } finally {
      setAdding(false);
    }
  };

  const writeReview = () => {
    if (status !== "signedIn") router.push("/auth/sign-in");
    else router.push({ pathname: "/product/[id]/write-review", params: { id: product.id, name: product.name } });
  };

  const backButton = (
    <IconButton
      icon={Platform.OS === "ios" ? "chevron-back" : "arrow-back"}
      label={t("common.back")}
      glass
      onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
    />
  );
  const heartButton = (
    <IconButton
      icon={saved ? "heart" : "heart-outline"}
      label={saved ? t("product.removeFromWishlist") : t("product.saveToWishlist")}
      color={saved ? colors.sale : colors.text}
      glass
      onPress={() => wishlist.toggle(product.id)}
    />
  );

  return (
    <KeyboardAvoider>
      <Stack.Screen
        options={{
          // Own round glass buttons over the photo. On iOS 26 the system's shared header glass
          // isn't a true circle, so it's hidden and the buttons draw their own.
          headerBackVisible: false,
          headerLeft: () => backButton,
          headerRight: () => heartButton,
          unstable_headerLeftItems: () => [{ type: "custom", element: backButton, hidesSharedBackground: true }],
          unstable_headerRightItems: () => [{ type: "custom", element: heartButton, hidesSharedBackground: true }],
        }}
      />
      {/* "never": the gallery runs up under the transparent header instead of being inset below it. */}
      <ScrollView
        ref={scrollRef}
        {...keyboardScrollProps}
        contentInsetAdjustmentBehavior="never"
        refreshControl={refreshControl}
        contentContainerStyle={{ paddingBottom: 120 + insets.bottom }}>
        {/* Gallery */}
        <View>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(event) => setPage(Math.round(event.nativeEvent.contentOffset.x / width))}
          >
            {images.map((image) => (
              <RemoteImage key={image.id} uri={image.url} alt={image.alt || product.name} style={{ width, height: width * 1.1 }} iconSize={48} />
            ))}
          </ScrollView>
          {images.length > 1 ? (
            <View style={{ position: "absolute", bottom: spacing.lg, alignSelf: "center", flexDirection: "row", gap: 6 }}>
              {images.map((image, index) => (
                <View
                  key={image.id}
                  style={{ width: index === page ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: index === page ? colors.text : colors.textSubtle }}
                />
              ))}
            </View>
          ) : null}
        </View>

        <View
          onLayout={(event) => {
            infoY.current = event.nativeEvent.layout.y;
          }}
          style={{ padding: screenPadding, gap: spacing.lg }}
        >
          {/* Title block */}
          <View style={{ gap: spacing.xs }}>
            {product.brand || product.category ? (
              <Text variant="overline" tone="muted">
                {[product.brand?.name, product.category?.name].filter(Boolean).join(" · ")}
              </Text>
            ) : null}
            <Text variant="title">{product.name}</Text>
            {product.rating.count > 0 ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push({ pathname: "/product/[id]/reviews", params: { id: product.id } })}
                style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs }}
              >
                <Stars rating={product.rating.average} />
                <Text variant="footnote" tone="muted">
                  {product.rating.average.toFixed(1)} · {t.plural("product.reviewCount", product.rating.count)}
                </Text>
              </Pressable>
            ) : null}
            <View style={{ marginTop: spacing.xs }}>
              <Price price={price} basePrice={basePrice} size="lg" />
            </View>
            <Text variant="footnote" tone={inStock ? (stock > 0 && stock <= 5 ? "sale" : "success") : "danger"} style={{ fontWeight: "600" }}>
              {!inStock
                ? t("product.outOfStock")
                : stock > 0 && stock <= 5 && (variant || !needsVariant)
                  ? t("product.onlyLeft", { count: stock })
                  : t("common.inStock")}
            </Text>
          </View>

          {product.shortDescription ? <Text tone="muted">{product.shortDescription}</Text> : null}

          {/* Options */}
          {needsVariant ? (
            <View
              onLayout={(event) => {
                optionsY.current = event.nativeEvent.layout.y;
              }}
              style={{ gap: spacing.lg }}
            >
              {useOptionGroups ? (
                groups.map(([key, values]) => (
                  <View key={key} style={{ gap: spacing.sm }}>
                    <Text variant="overline" tone="muted">
                      {optionLabel(key)}
                      {selectedOptions[key] ? `: ${selectedOptions[key]}` : ""}
                    </Text>
                    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
                      {values.map((value) => {
                        const available = product.variants.some(
                          (item) => item.inStock && item.options?.[key] === value && groups.every(([other]) => other === key || !selectedOptions[other] || item.options?.[other] === selectedOptions[other]),
                        );
                        return (
                          <Chip
                            key={value}
                            label={available ? value : t("product.optionSoldOut", { value })}
                            swatch={optionKind(key) === "color" ? swatchColors(value) : undefined}
                            selected={selectedOptions[key] === value}
                            onPress={() => setSelectedOptions((current) => ({ ...current, [key]: value }))}
                          />
                        );
                      })}
                    </View>
                    {showMissing && !selectedOptions[key] ? <OptionError message={requiredMessage(key)} /> : null}
                  </View>
                ))
              ) : (
                <View style={{ gap: spacing.sm }}>
                  <Text variant="overline" tone="muted">
                    {t("product.options")}
                  </Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
                    {product.variants.map((item) => (
                      <Chip
                        key={item.id}
                        label={item.inStock ? item.name : t("product.optionSoldOut", { value: item.name })}
                        swatch={swatchColors(item.color)}
                        selected={variantId === item.id}
                        onPress={() => setVariantId(item.id)}
                      />
                    ))}
                  </View>
                  {showMissing && !variant ? <OptionError message={requiredMessage()} /> : null}
                </View>
              )}
              {unavailable ? <OptionError message={t("product.combinationUnavailable")} /> : null}
            </View>
          ) : null}

          {inStock ? (
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <Text variant="overline" tone="muted">
                {t("common.quantity")}
              </Text>
              <QuantityStepper value={Math.min(quantity, maxQuantity)} max={maxQuantity} onChange={setQuantity} changeOnType />
            </View>
          ) : null}

          <AlertButtons productId={product.id} variantId={variant?.id ?? null} inStock={inStock} />

          {/* Description */}
          {product.description ? (
            <View style={{ gap: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 0.5, borderTopColor: colors.border }}>
              <Text variant="headline">{t("product.details")}</Text>
              <Text tone="muted" style={{ lineHeight: 24 }}>
                {product.description}
              </Text>
              <Text variant="caption" tone="subtle">
                {t("product.sku", { sku: variant?.sku ?? product.sku })}
              </Text>
            </View>
          ) : null}

          {/* Reviews */}
          <View style={{ gap: spacing.md, paddingTop: spacing.sm, borderTopWidth: 0.5, borderTopColor: colors.border }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <Text variant="headline">{t("nav.reviews")}</Text>
              <Button title={t("nav.writeReview")} size="sm" variant="outline" icon="create-outline" onPress={writeReview} />
            </View>
            {reviews.data && reviews.data.data.length > 0 ? (
              <>
                {reviews.data.data.map((review) => (
                  <View key={review.id} style={{ gap: spacing.xs, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface }}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                      <Stars rating={review.rating} size={12} />
                      <Text variant="caption" tone="subtle">
                        {formatDate(review.createdAt)}
                      </Text>
                    </View>
                    {review.title ? <Text variant="callout">{review.title}</Text> : null}
                    <Text variant="subhead" tone="muted" numberOfLines={4}>
                      {review.comment}
                    </Text>
                    <ReviewExtras review={review} />
                    <Text variant="caption" tone="subtle">
                      {review.authorName}
                    </Text>
                  </View>
                ))}
                {reviews.data.meta.totalItems > reviews.data.data.length ? (
                  <Button
                    title={t.plural("product.seeAllReviews", reviews.data.meta.totalItems)}
                    variant="ghost"
                    size="sm"
                    onPress={() => router.push({ pathname: "/product/[id]/reviews", params: { id: product.id } })}
                  />
                ) : null}
              </>
            ) : reviews.isLoading ? (
              <SkeletonPulse style={{ gap: spacing.lg }}>
                {[0, 1].map((index) => (
                  <View key={index} style={{ gap: spacing.xs }}>
                    <Bone width={110} height={12} />
                    <Bone width="100%" height={13} />
                    <Bone width="75%" height={13} />
                  </View>
                ))}
              </SkeletonPulse>
            ) : (
              <Text variant="subhead" tone="muted">
                {t("product.noReviews")}
              </Text>
            )}
          </View>
        </View>

        <ProductRow title={t("product.boughtTogether")} products={boughtTogether.data} />
        <ProductRow title={t("product.related")} products={product.relatedProducts} />
      </ScrollView>

      {/* Sticky purchase bar */}
      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          paddingHorizontal: screenPadding,
          paddingTop: spacing.md,
          paddingBottom: insets.bottom + spacing.md,
          backgroundColor: colors.surface,
          boxShadow: shadows.bar,
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.md,
        }}
      >
        {inCart ? (
          <Button title={t("product.viewCart")} variant="outline" size="lg" icon="bag-outline" onPress={() => router.navigate("/cart")} style={{ flex: 1 }} />
        ) : null}
        {/* "Added" is only a confirmation (taps do nothing); after 2s it turns back into "Add to cart" to add more. */}
        <Button
          title={
            !inStock
              ? t("product.outOfStock")
              : added
                ? t("product.added")
                : unavailable
                  ? t("product.unavailable")
                  : needsVariant && !variant
                    ? selectPrompt()
                    : t("product.addToCart")
          }
          icon={added ? "checkmark" : "bag-add-outline"}
          size="lg"
          loading={adding}
          disabled={!inStock || unavailable}
          onPress={added ? undefined : addToCart}
          style={{ flex: 1 }}
        />
      </View>
    </KeyboardAvoider>
  );
}

/** Inline message under an option group. */
function OptionError({ message }: { message: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs }}>
      <Ionicons name="alert-circle" size={16} color={colors.danger} />
      <Text variant="footnote" tone="danger" style={{ flex: 1, fontWeight: "600" }}>
        {message}
      </Text>
    </View>
  );
}
