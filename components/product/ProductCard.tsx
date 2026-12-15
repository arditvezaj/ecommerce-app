import { router } from "expo-router";
import { memo } from "react";
import { Pressable, View, type StyleProp, type ViewStyle } from "react-native";
import { Price, Stars } from "@/components/ui/Bits";
import { IconButton } from "@/components/ui/Button";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { Text } from "@/components/ui/Text";
import { radius, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useWishlistItem } from "@/hooks/useWishlist";
import type { Product } from "@/lib/api/types";
import { useT } from "@/lib/i18n";

/** Heart toggle. Its own component so a wishlist change re-renders one heart, not every card. */
const WishlistHeart = memo(function WishlistHeart({ productId }: { productId: string }) {
  const { colors } = useTheme();
  const { saved, toggle } = useWishlistItem(productId);
  const t = useT();
  return (
    <IconButton
      icon={saved ? "heart" : "heart-outline"}
      label={saved ? t("ui.removeFromWishlist") : t("ui.saveToWishlist")}
      color={saved ? colors.sale : colors.text}
      size={18}
      filled
      onPress={toggle}
      style={{ position: "absolute", top: spacing.sm, right: spacing.sm }}
    />
  );
});

export const ProductCard = memo(function ProductCard({ product, style, width }: { product: Product; style?: StyleProp<ViewStyle>; width?: number }) {
  const { colors } = useTheme();
  const t = useT();
  const discount = product.onSale ? Math.round((1 - product.price / product.basePrice) * 100) : 0;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={product.name}
      onPress={() => router.push({ pathname: "/product/[id]", params: { id: product.id } })}
      style={({ pressed }) => [{ width, gap: spacing.sm, opacity: pressed ? 0.85 : 1 }, style]}
    >
      <View>
        <RemoteImage
          uri={product.thumbnailUrl}
          alt={product.images[0]?.alt || product.name}
          style={{ width: "100%", aspectRatio: 4 / 5, borderRadius: radius.lg, borderCurve: "continuous" }}
        />
        <WishlistHeart productId={product.id} />
        {discount > 0 ? (
          <View style={{ position: "absolute", top: spacing.sm, left: spacing.sm, backgroundColor: colors.sale, borderRadius: radius.full, paddingHorizontal: spacing.sm, paddingVertical: 3 }}>
            <Text variant="caption" style={{ color: "#FFFFFF", fontWeight: "700" }}>
              −{discount}%
            </Text>
          </View>
        ) : null}
        {!product.inStock ? (
          <View style={{ position: "absolute", bottom: spacing.sm, left: spacing.sm, backgroundColor: colors.surface, borderRadius: radius.full, paddingHorizontal: spacing.sm, paddingVertical: 3 }}>
            <Text variant="caption" tone="muted">
              {t("common.soldOut")}
            </Text>
          </View>
        ) : null}
      </View>
      <View style={{ gap: 2, paddingHorizontal: spacing.xxs }}>
        {product.brand ? (
          <Text variant="caption" tone="subtle" numberOfLines={1}>
            {product.brand.name}
          </Text>
        ) : null}
        <Text variant="callout" numberOfLines={2}>
          {product.name}
        </Text>
        {product.rating.count > 0 ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs }}>
            <Stars rating={product.rating.average} size={11} />
            <Text variant="caption" tone="subtle">
              ({product.rating.count})
            </Text>
          </View>
        ) : null}
        <View style={{ marginTop: 2 }}>
          <Price price={product.price} basePrice={product.basePrice} size="sm" />
        </View>
      </View>
    </Pressable>
  );
});
