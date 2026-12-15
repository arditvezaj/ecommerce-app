import { router } from "expo-router";
import { Pressable, View, type StyleProp, type ViewStyle } from "react-native";
import { Price, Stars } from "@/components/ui/Bits";
import { IconButton } from "@/components/ui/Button";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { Text } from "@/components/ui/Text";
import { radius, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useWishlist } from "@/hooks/useWishlist";
import type { Product } from "@/lib/api/types";

export function ProductCard({ product, style, width }: { product: Product; style?: StyleProp<ViewStyle>; width?: number }) {
  const { colors } = useTheme();
  const wishlist = useWishlist();
  const saved = wishlist.isSaved(product.id);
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
        <IconButton
          icon={saved ? "heart" : "heart-outline"}
          label={saved ? "Remove from wishlist" : "Save to wishlist"}
          color={saved ? colors.sale : colors.text}
          size={18}
          filled
          onPress={() => wishlist.toggle(product.id)}
          style={{ position: "absolute", top: spacing.sm, right: spacing.sm }}
        />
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
              Sold out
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
}
