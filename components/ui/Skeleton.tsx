import { useEffect, type ReactNode } from "react";
import { View, type DimensionValue, type StyleProp, type ViewStyle } from "react-native";
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";

import { radius as radii, screenPadding, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useT } from "@/lib/i18n";

/**
 * Placeholders shaped like the content they stand in for, shown during a first load
 * instead of a spinner so the layout doesn't jump when data arrives.
 *
 * One <SkeletonPulse> animates a whole group (a single shared value), and the
 * <Bone>s inside are plain views, so a screen full of placeholders stays cheap.
 * With Reduce Motion on, the pulse is replaced by a static placeholder.
 */
export function SkeletonPulse({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useT();
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) return;
    opacity.value = withRepeat(withTiming(0.45, { duration: 800, easing: Easing.inOut(Easing.ease) }), -1, true);
    return () => cancelAnimation(opacity);
  }, [opacity, reduceMotion]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      accessible
      accessibilityLabel={t("common.loading")}
      accessibilityState={{ busy: true }}
      aria-busy
      // Placeholders are decorative; don't let a tap land on them.
      pointerEvents="none"
      style={[animatedStyle, style]}
    >
      {children}
    </Animated.View>
  );
}

/** One placeholder block. Defaults to a line of body text. */
export function Bone({
  width = "100%",
  height = 14,
  radius = radii.sm,
  style,
}: {
  width?: DimensionValue;
  height?: DimensionValue;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return <View style={[{ width, height, borderRadius: radius, borderCurve: "continuous", backgroundColor: colors.surfaceMuted }, style]} />;
}

/** A surface card, like the ones list rows sit in. */
function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return <View style={[{ padding: spacing.lg, borderRadius: radii.lg, borderCurve: "continuous", backgroundColor: colors.surface }, style]}>{children}</View>;
}

const repeat = (count: number) => Array.from({ length: count }, (_, index) => index);

// ─── Products ──────────────────────────────────────────────────────────────────

/** Matches <ProductCard>: square image, brand, name, price. Use inside a <SkeletonPulse>. */
export function ProductCardSkeleton({ width }: { width?: number }) {
  return (
    <View style={{ width, gap: spacing.sm }}>
      <Bone width="100%" height="auto" radius={radii.lg} style={{ aspectRatio: 1 }} />
      <View style={{ gap: spacing.xs, paddingHorizontal: spacing.xxs }}>
        <Bone width="35%" height={10} />
        <Bone width="90%" height={14} />
        <Bone width="45%" height={16} style={{ marginTop: spacing.xxs }} />
      </View>
    </View>
  );
}

/** A two-column grid of product cards. */
export function ProductGridSkeleton({ count = 4, columnWidth, style }: { count?: number; columnWidth: number; style?: StyleProp<ViewStyle> }) {
  return (
    <SkeletonPulse style={[{ flexDirection: "row", flexWrap: "wrap", gap: spacing.md, rowGap: spacing.xl, paddingHorizontal: screenPadding }, style]}>
      {repeat(count).map((index) => (
        <ProductCardSkeleton key={index} width={columnWidth} />
      ))}
    </SkeletonPulse>
  );
}

/** A horizontal row of product cards (home "Featured"). */
export function ProductRowSkeleton({ count = 3, cardWidth }: { count?: number; cardWidth: number }) {
  return (
    <SkeletonPulse style={{ flexDirection: "row", gap: spacing.md, paddingHorizontal: screenPadding, overflow: "hidden" }}>
      {repeat(count).map((index) => (
        <ProductCardSkeleton key={index} width={cardWidth} />
      ))}
    </SkeletonPulse>
  );
}

/** A horizontal row of round category tiles. */
export function CategoryRowSkeleton({ count = 5 }: { count?: number }) {
  return (
    <SkeletonPulse style={{ flexDirection: "row", gap: spacing.md, paddingHorizontal: screenPadding, overflow: "hidden" }}>
      {repeat(count).map((index) => (
        <View key={index} style={{ width: 84, alignItems: "center", gap: spacing.sm }}>
          <Bone width={72} height={72} radius={radii.full} />
          <Bone width={52} height={10} />
        </View>
      ))}
    </SkeletonPulse>
  );
}

/** A section heading with "See all" on the right. */
export function SectionHeaderSkeleton() {
  return (
    <SkeletonPulse style={{ paddingHorizontal: screenPadding, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
      <Bone width={140} height={20} />
      <Bone width={48} height={12} />
    </SkeletonPulse>
  );
}

/** The product page: image, title, price, options, description. */
export function ProductDetailSkeleton() {
  return (
    <SkeletonPulse style={{ flex: 1 }}>
      {/* The gallery is 1.1× the screen width tall and runs under the transparent header. */}
      <Bone width="100%" height="auto" radius={0} style={{ aspectRatio: 1 / 1.1 }} />
      <View style={{ padding: screenPadding, gap: spacing.md }}>
        <Bone width="30%" height={12} />
        <Bone width="85%" height={24} />
        <Bone width="40%" height={14} />
        <Bone width="35%" height={24} style={{ marginTop: spacing.xs }} />
        <View style={{ gap: spacing.sm, marginTop: spacing.lg }}>
          <Bone width={60} height={12} />
          <View style={{ flexDirection: "row", gap: spacing.sm }}>
            {repeat(4).map((index) => (
              <Bone key={index} width={56} height={36} radius={radii.full} />
            ))}
          </View>
        </View>
        <View style={{ gap: spacing.sm, marginTop: spacing.lg }}>
          <Bone width="100%" />
          <Bone width="95%" />
          <Bone width="70%" />
        </View>
      </View>
    </SkeletonPulse>
  );
}

// ─── Lists ─────────────────────────────────────────────────────────────────────

type ListVariant = "order" | "notification" | "review" | "address" | "cart" | "staffOrder";

/** Matches one row of the named list. Use inside a <SkeletonPulse>. */
export function ListRowSkeleton({ variant }: { variant: ListVariant }) {
  switch (variant) {
    case "order":
      return (
        <Card style={{ gap: spacing.md }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <View style={{ gap: spacing.xs, flex: 1 }}>
              <Bone width="45%" height={17} />
              <Bone width="30%" height={12} />
            </View>
            <Bone width={72} height={22} radius={radii.full} />
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
            {repeat(3).map((index) => (
              <Bone key={index} width={44} height={52} radius={radii.sm} />
            ))}
            <View style={{ flex: 1 }} />
            <View style={{ alignItems: "flex-end", gap: spacing.xs }}>
              <Bone width={64} height={17} />
              <Bone width={44} height={10} />
            </View>
          </View>
        </Card>
      );
    case "staffOrder":
      return (
        <Card style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Bone width="40%" height={17} />
            <Bone width={72} height={22} radius={radii.full} />
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Bone width="55%" height={14} />
            <Bone width={56} height={14} />
          </View>
          <Bone width="30%" height={10} />
        </Card>
      );
    case "notification":
      return (
        <Card style={{ flexDirection: "row", gap: spacing.md }}>
          <Bone width={40} height={40} radius={radii.full} />
          <View style={{ flex: 1, gap: spacing.xs }}>
            <Bone width="60%" height={15} />
            <Bone width="95%" height={13} />
            <Bone width="30%" height={10} />
          </View>
        </Card>
      );
    case "review":
      return (
        <Card style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Bone width={80} height={13} />
            <Bone width={64} height={10} />
          </View>
          <Bone width="50%" height={16} />
          <Bone width="100%" height={13} />
          <Bone width="80%" height={13} />
        </Card>
      );
    case "address":
      return (
        <Card style={{ gap: spacing.xs }}>
          <Bone width="35%" height={17} />
          <Bone width="80%" height={13} style={{ marginTop: spacing.xs }} />
          <Bone width="60%" height={13} />
        </Card>
      );
    case "cart":
      return (
        <Card style={{ flexDirection: "row", gap: spacing.md, padding: spacing.md }}>
          <Bone width={84} height={100} radius={radii.md} />
          <View style={{ flex: 1, gap: spacing.xs }}>
            <Bone width="80%" height={15} />
            <Bone width="40%" height={12} />
            <View style={{ flex: 1 }} />
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Bone width={100} height={34} radius={radii.full} />
              <Bone width={56} height={17} />
            </View>
          </View>
        </Card>
      );
  }
}

/** A column of list-row placeholders, padded like the real list. */
export function ListSkeleton({
  variant,
  count = 5,
  gap = spacing.md,
  padded = true,
  style,
}: {
  variant: ListVariant;
  count?: number;
  gap?: number;
  /** Adds the screen-edge padding the real lists use. Off when placed inside a list's own padding. */
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <SkeletonPulse style={[{ gap }, padded && { padding: screenPadding }, style]}>
      {repeat(count).map((index) => (
        <ListRowSkeleton key={index} variant={variant} />
      ))}
    </SkeletonPulse>
  );
}

// ─── Detail screens ────────────────────────────────────────────────────────────

/** An order page (customer or staff): status card, items, totals. */
export function OrderDetailSkeleton() {
  return (
    <SkeletonPulse style={{ padding: screenPadding, gap: spacing.xl }}>
      <Card style={{ gap: spacing.lg }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <View style={{ gap: spacing.xs }}>
            <Bone width={60} height={10} />
            <Bone width={120} height={17} />
          </View>
          <Bone width={72} height={22} radius={radii.full} />
        </View>
        <View style={{ flexDirection: "row", gap: spacing.xs }}>
          {repeat(4).map((index) => (
            <Bone key={index} height={6} radius={3} style={{ flex: 1 }} />
          ))}
        </View>
      </Card>
      <Card style={{ gap: spacing.md }}>
        {repeat(2).map((index) => (
          <View key={index} style={{ flexDirection: "row", gap: spacing.md, alignItems: "center" }}>
            <Bone width={56} height={66} radius={radii.sm} />
            <View style={{ flex: 1, gap: spacing.xs }}>
              <Bone width="75%" height={15} />
              <Bone width="35%" height={12} />
            </View>
            <Bone width={56} height={15} />
          </View>
        ))}
      </Card>
      <Card style={{ gap: spacing.sm }}>
        {repeat(3).map((index) => (
          <View key={index} style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Bone width="30%" height={14} />
            <Bone width={64} height={14} />
          </View>
        ))}
      </Card>
    </SkeletonPulse>
  );
}

/** Checkout: grouped option sections (address, shipping, payment). */
export function CheckoutSkeleton() {
  return (
    <SkeletonPulse style={{ padding: screenPadding, gap: spacing.xl }}>
      {[2, 2, 2].map((rows, group) => (
        <View key={group} style={{ gap: spacing.sm }}>
          <Bone width={120} height={11} style={{ marginHorizontal: spacing.xs }} />
          <Card style={{ gap: spacing.lg }}>
            {repeat(rows).map((index) => (
              <View key={index} style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                <Bone width={20} height={20} radius={radii.full} />
                <View style={{ flex: 1, gap: spacing.xs }}>
                  <Bone width="45%" height={15} />
                  <Bone width="75%" height={12} />
                </View>
              </View>
            ))}
          </Card>
        </View>
      ))}
    </SkeletonPulse>
  );
}

/** Staff stock check: product header and the big stock figure. */
export function StockSkeleton() {
  return (
    <SkeletonPulse style={{ padding: screenPadding, gap: spacing.xl }}>
      <View style={{ flexDirection: "row", gap: spacing.lg, alignItems: "center" }}>
        <Bone width={88} height={88} radius={radii.md} />
        <View style={{ flex: 1, gap: spacing.sm }}>
          <Bone width="80%" height={20} />
          <Bone width="45%" height={13} />
        </View>
      </View>
      <Bone width="100%" height={140} radius={radii.xl} />
      <Card style={{ gap: spacing.md }}>
        {repeat(3).map((index) => (
          <View key={index} style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Bone width="35%" height={14} />
            <Bone width={72} height={14} />
          </View>
        ))}
      </Card>
    </SkeletonPulse>
  );
}

/** A form of labelled text fields (e.g. editing an address that is still loading). */
export function FormSkeleton({ fields = 5 }: { fields?: number }) {
  return (
    <SkeletonPulse style={{ padding: screenPadding, gap: spacing.lg }}>
      {repeat(fields).map((index) => (
        <View key={index} style={{ gap: spacing.sm }}>
          <Bone width={90} height={12} />
          <Bone width="100%" height={50} radius={radii.md} />
        </View>
      ))}
    </SkeletonPulse>
  );
}

/** Totals rows for a summary panel whose quote is still loading. */
export function SummarySkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <SkeletonPulse style={{ gap: spacing.sm, paddingVertical: spacing.xs }}>
      {repeat(rows).map((index) => (
        <View key={index} style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Bone width="30%" height={14} />
          <Bone width={64} height={14} />
        </View>
      ))}
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: spacing.xs }}>
        <Bone width="25%" height={18} />
        <Bone width={88} height={22} />
      </View>
    </SkeletonPulse>
  );
}

/** The home promotions carousel (one card in view). */
export function PromoSkeleton({ height = 184 }: { height?: number }) {
  return (
    <SkeletonPulse style={{ paddingHorizontal: screenPadding }}>
      <Bone width="100%" height={height} radius={radii.xl} />
    </SkeletonPulse>
  );
}
