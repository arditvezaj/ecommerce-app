import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useEffect, useRef, useState, type ComponentProps, type ComponentRef } from "react";
import { FlatList, Platform, Pressable, useWindowDimensions, View } from "react-native";
import Animated, { Extrapolation, interpolate, interpolateColor, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue, type SharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { RemoteImage } from "@/components/ui/RemoteImage";
import { Text } from "@/components/ui/Text";
import { radius, screenPadding, spacing } from "@/constants/theme";
import { useMoney } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import type { Promotion } from "@/lib/api/types";
import { useT } from "@/lib/i18n";
import { pendingCoupon } from "@/lib/pendingCoupon";

type IconName = ComponentProps<typeof Ionicons>["name"];

/** Banner colour themes. Fixed colours: each banner keeps its look in light and dark mode. */
const THEMES: Record<string, { bg: string; fg: string; muted: string; accent: string; icon: IconName }> = {
  holiday: { bg: "#8A1C1C", fg: "#FFFFFF", muted: "rgba(255,255,255,0.78)", accent: "#FCD34D", icon: "gift" },
  night: { bg: "#1B2A41", fg: "#FFFFFF", muted: "rgba(255,255,255,0.75)", accent: "#7DD3FC", icon: "snow" },
  gold: { bg: "#F2C14E", fg: "#2E2104", muted: "rgba(46,33,4,0.72)", accent: "#2E2104", icon: "trophy" },
  teal: { bg: "#0F6E5C", fg: "#FFFFFF", muted: "rgba(255,255,255,0.78)", accent: "#A7F3D0", icon: "pricetags" },
  plum: { bg: "#5B2A86", fg: "#FFFFFF", muted: "rgba(255,255,255,0.78)", accent: "#F0ABFC", icon: "sparkles" },
};

const HEIGHT = 184;
const AUTOPLAY_MS = 5000;
/** After the customer swipes, wait this long before auto-advancing again. */
const RESUME_AFTER_MS = 8000;

export function PromoCarousel({ promotions }: { promotions: Promotion[] }) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const listRef = useRef<ComponentRef<typeof FlatList<Promotion>>>(null);
  // Live scroll position, in pages (1.5 = halfway between card 2 and 3). Drives the dots on the UI thread.
  const progress = useSharedValue(0);
  const lastPage = useSharedValue(0);
  const [index, setIndex] = useState(0);
  const [pausedUntil, setPausedUntil] = useState(0);

  const cardWidth = width - screenPadding * 2;
  const step = cardWidth + spacing.md;
  const count = promotions.length;

  // Auto-advance, unless there's one card, motion is reduced, or the customer just swiped.
  useEffect(() => {
    if (count < 2 || reduceMotion) return;
    const delay = Math.max(AUTOPLAY_MS, pausedUntil - Date.now());
    const timer = setTimeout(() => {
      const next = (index + 1) % count;
      listRef.current?.scrollToOffset({ offset: next * step, animated: true });
      setIndex(next);
    }, delay);
    return () => clearTimeout(timer);
  }, [index, count, step, reduceMotion, pausedUntil]);

  // Track the page continuously instead of on momentum end: a fast second swipe
  // cancels the first one's momentum-end event, which left the dots on the wrong card.
  const onScroll = useAnimatedScrollHandler((event) => {
    const page = event.contentOffset.x / step;
    progress.value = page;
    const nearest = Math.min(Math.max(Math.round(page), 0), count - 1);
    if (nearest !== lastPage.value) {
      lastPage.value = nearest;
      scheduleOnRN(setIndex, nearest);
    }
  });

  if (count === 0) return null;

  return (
    <View style={{ gap: spacing.sm }}>
      <Animated.FlatList
        ref={listRef}
        horizontal
        data={promotions}
        keyExtractor={(item) => item.id}
        showsHorizontalScrollIndicator={false}
        snapToInterval={step}
        decelerationRate="fast"
        disableIntervalMomentum
        contentContainerStyle={{ paddingHorizontal: screenPadding, gap: spacing.md }}
        onScrollBeginDrag={() => setPausedUntil(Date.now() + RESUME_AFTER_MS)}
        onScroll={onScroll}
        scrollEventThrottle={16}
        getItemLayout={(_, i) => ({ length: step, offset: step * i, index: i })}
        renderItem={({ item }) => <PromoCard promotion={item} width={cardWidth} />}
      />
      {count > 1 ? (
        <View style={{ flexDirection: "row", justifyContent: "center", gap: 6 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {promotions.map((item, i) => (
            <Dot key={item.id} index={i} progress={progress} active={colors.text} inactive={colors.border} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** Grows and darkens as its card scrolls into place, so it always matches what's on screen. */
function Dot({ index, progress, active, inactive }: { index: number; progress: SharedValue<number>; active: string; inactive: string }) {
  const style = useAnimatedStyle(() => {
    const distance = Math.min(Math.abs(progress.value - index), 1);
    return {
      width: interpolate(distance, [0, 1], [18, 6], Extrapolation.CLAMP),
      backgroundColor: interpolateColor(distance, [0, 1], [active, inactive]),
    };
  });
  return <Animated.View style={[{ height: 6, borderRadius: 3 }, style]} />;
}

function openLink(link: Promotion["link"]) {
  switch (link.type) {
    case "CATEGORY":
      if (link.value) router.push({ pathname: "/search", params: { category: link.value } });
      return;
    case "BRAND":
      if (link.value) router.push({ pathname: "/search", params: { brand: link.value } });
      return;
    case "PRODUCT":
      if (link.value) router.push({ pathname: "/product/[id]", params: { id: link.value } });
      return;
    case "FEATURED":
      router.push({ pathname: "/search", params: { featured: "1" } });
      return;
    case "SEARCH":
      router.push({ pathname: "/search", params: link.value ? { q: link.value } : {} });
      return;
    default:
      return;
  }
}

/** "Ends today", "Ends in 3 days"… only shown for the last two weeks. */
function endsLabel(endsAt: string | null, t: ReturnType<typeof useT>) {
  if (!endsAt) return null;
  const days = Math.ceil((new Date(endsAt).getTime() - Date.now()) / 86_400_000);
  if (days > 14 || days < 0) return null;
  if (days <= 1) return t("promo.endsToday");
  return t.plural("promo.endsIn", days);
}

function PromoCard({ promotion, width }: { promotion: Promotion; width: number }) {
  const money = useMoney();
  const t = useT();
  const theme = THEMES[promotion.theme] ?? THEMES.teal;
  const [saved, setSaved] = useState(false);
  const ends = endsLabel(promotion.endsAt, t);
  const coupon = promotion.coupon;
  const tappable = promotion.link.type !== "NONE";

  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 2500);
    return () => clearTimeout(timer);
  }, [saved]);

  const saveCoupon = () => {
    if (!coupon) return;
    pendingCoupon.set(coupon.code);
    setSaved(true);
    if (Platform.OS !== "web") void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const couponHint = coupon?.minimumOrderValue ? t("promo.minimumOrder", { amount: money(coupon.minimumOrderValue) }) : null;

  return (
    <Pressable
      accessibilityRole={tappable ? "button" : undefined}
      accessibilityLabel={[promotion.badge, promotion.title, promotion.subtitle, ends].filter(Boolean).join(". ")}
      disabled={!tappable}
      onPress={() => openLink(promotion.link)}
      style={({ pressed }) => ({
        width,
        height: HEIGHT,
        borderRadius: radius.xl,
        backgroundColor: theme.bg,
        overflow: "hidden",
        transform: [{ scale: pressed ? 0.985 : 1 }],
      })}
    >
      {/* Decoration: soft circles and a large theme icon, or the banner photo. */}
      <View style={{ position: "absolute", right: -50, top: -60, width: 200, height: 200, borderRadius: 100, backgroundColor: theme.fg, opacity: 0.08 }} />
      <View style={{ position: "absolute", right: 40, bottom: -80, width: 150, height: 150, borderRadius: 75, backgroundColor: theme.fg, opacity: 0.06 }} />
      {promotion.imageUrl ? (
        <View style={{ position: "absolute", right: spacing.lg, top: spacing.lg, bottom: spacing.lg, width: width * 0.32, borderRadius: radius.lg, overflow: "hidden" }}>
          <RemoteImage uri={promotion.imageUrl} style={{ width: "100%", height: "100%" }} iconSize={24} />
        </View>
      ) : (
        <Ionicons name={theme.icon} size={92} color={theme.fg} style={{ position: "absolute", right: spacing.xl, top: spacing.xl, opacity: 0.22, transform: [{ rotate: "-12deg" }] }} />
      )}

      <View style={{ flex: 1, padding: spacing.lg, justifyContent: "space-between", maxWidth: promotion.imageUrl ? width * 0.62 : width * 0.72 }}>
        <View style={{ gap: spacing.xs }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm, flexWrap: "wrap" }}>
            {promotion.badge ? (
              <View style={{ paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: radius.full, backgroundColor: theme.accent }}>
                <Text variant="caption" style={{ color: theme.bg, fontWeight: "700", letterSpacing: 0.3 }}>
                  {promotion.badge.toUpperCase()}
                </Text>
              </View>
            ) : null}
            {ends ? (
              <Text variant="caption" style={{ color: theme.muted, fontWeight: "600" }}>
                {ends}
              </Text>
            ) : null}
          </View>
          <Text variant="title" numberOfLines={2} style={{ color: theme.fg }}>
            {promotion.title}
          </Text>
          {promotion.subtitle ? (
            <Text variant="footnote" numberOfLines={2} style={{ color: theme.muted }}>
              {promotion.subtitle}
            </Text>
          ) : null}
        </View>

        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
          {coupon ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={saved ? t("promo.codeSavedLabel", { code: coupon.code }) : t("promo.useCodeLabel", { code: coupon.code })}
              accessibilityHint={couponHint ?? undefined}
              onPress={saveCoupon}
              hitSlop={6}
              style={({ pressed }) => ({
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                paddingHorizontal: spacing.md,
                paddingVertical: 6,
                borderRadius: radius.md,
                borderWidth: 1.5,
                borderStyle: "dashed",
                borderColor: theme.accent,
                backgroundColor: saved ? theme.accent : "transparent",
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <Ionicons name={saved ? "checkmark" : "ticket-outline"} size={14} color={saved ? theme.bg : theme.fg} />
              <Text variant="footnote" style={{ color: saved ? theme.bg : theme.fg, fontWeight: "700", letterSpacing: 0.5 }}>
                {saved ? t("promo.savedForCheckout") : coupon.code}
              </Text>
            </Pressable>
          ) : null}
          {tappable && promotion.ctaLabel ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
              <Text variant="footnote" style={{ color: theme.fg, fontWeight: "700" }}>
                {promotion.ctaLabel}
              </Text>
              <Ionicons name="chevron-forward" size={14} color={theme.fg} />
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}
