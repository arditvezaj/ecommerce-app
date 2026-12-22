import { useQuery } from "@tanstack/react-query";
import { Stack, useLocalSearchParams } from "expo-router";
import { ScrollView, View } from "react-native";

import { Row, Section } from "@/components/ui/Bits";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { StockSkeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { radius, screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useRefreshControl } from "@/hooks/useRefreshControl";
import { useMoney } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { staffApi, staffKeys } from "@/lib/api/staff";
import { useT } from "@/lib/i18n";

/** Stock check for a scanned product (read-only). */
export default function StaffProductScreen() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const money = useMoney();
  const bottomPadding = useBottomPadding();
  const product = useQuery({ queryKey: staffKeys.product(id), queryFn: () => staffApi.products.get(id) });
  const refreshControl = useRefreshControl(() => product.refetch());

  if (product.data === undefined) {
    return product.error ? <ErrorState error={product.error} onRetry={() => product.refetch()} /> : <StockSkeleton />;
  }
  const data = product.data;
  const level = !data.trackInventory ? "untracked" : data.stock <= 0 ? "out" : data.stock <= data.lowStockThreshold ? "low" : "ok";
  const levelColor = level === "out" ? colors.danger : level === "low" ? colors.warning : level === "ok" ? colors.success : colors.textMuted;
  const levelBg = level === "out" ? colors.dangerSoft : level === "low" ? colors.warningSoft : level === "ok" ? colors.accentSoft : colors.surfaceMuted;
  const levelLabel = level === "out" ? t("staff.outOfStock") : level === "low" ? t("staff.lowStock") : level === "ok" ? t("staff.inStock") : t("staff.notTracked");

  return (
    <ScrollView
      contentContainerStyle={{ padding: screenPadding, gap: spacing.xl, paddingBottom: bottomPadding }}
      refreshControl={refreshControl}
    >
      <Stack.Screen options={{ title: data.sku }} />
      <View style={{ flexDirection: "row", gap: spacing.lg, alignItems: "center" }}>
        <RemoteImage uri={data.images[0]?.url} alt={data.name} style={{ width: 88, height: 88, borderRadius: radius.md }} iconSize={24} />
        <View style={{ flex: 1, gap: spacing.xs }}>
          <Text variant="title">{data.name}</Text>
          <Text variant="subhead" tone="muted" selectable>
            {t("staff.sku")} {data.sku}
          </Text>
          {data.barcode ? (
            <Text variant="footnote" tone="subtle" selectable>
              {t("staff.barcode")} {data.barcode}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={{ alignItems: "center", gap: spacing.xs, padding: spacing.xl, borderRadius: radius.xl, borderCurve: "continuous", backgroundColor: levelBg }}>
        {data.trackInventory ? (
          <Text variant="display" style={{ color: levelColor, fontSize: 44, lineHeight: 50, fontVariant: ["tabular-nums"] }}>
            {Math.max(data.stock, 0)}
          </Text>
        ) : null}
        <Text variant="headline" style={{ color: levelColor }}>
          {levelLabel}
        </Text>
        {data.trackInventory ? (
          <Text variant="footnote" tone="muted">
            {t("staff.lowStockAt", { count: data.lowStockThreshold })}
          </Text>
        ) : null}
      </View>

      <Section>
        <Row first icon="pricetag-outline" title={t("staff.price")} value={money(data.discountPrice ?? data.basePrice)} />
      </Section>

      {data.variants.length ? (
        <Section title={t("staff.variants")}>
          {data.variants.map((variant, index) => (
            <Row key={variant.id} first={index === 0} title={variant.name} subtitle={variant.sku} value={data.trackInventory ? String(variant.stock) : undefined} />
          ))}
        </Section>
      ) : null}
    </ScrollView>
  );
}
