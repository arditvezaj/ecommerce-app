import Ionicons from "@expo/vector-icons/Ionicons";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import type { ComponentProps, ReactNode } from "react";
import { Pressable, View } from "react-native";

import { RemoteImage } from "@/components/ui/RemoteImage";
import { Text } from "@/components/ui/Text";
import { radius, screenPadding, spacing } from "@/constants/theme";
import { useMoney } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { api, queryKeys } from "@/lib/api/store";
import { useT } from "@/lib/i18n";

const MIN_LETTERS = 2;

/** Matches under the search field while typing. Only a shortcut: when it can't load, the results below still do. */
export function SearchSuggestions({ search, onCategory, onBrand, onClose }: { search: string; onCategory: (slug: string) => void; onBrand: (slug: string) => void; onClose: () => void }) {
  const { colors } = useTheme();
  const t = useT();
  const money = useMoney();
  const enabled = search.length >= MIN_LETTERS;
  const { data } = useQuery({
    queryKey: queryKeys.suggestions(search),
    queryFn: ({ signal }) => api.catalog.suggestions(search, signal),
    enabled,
    placeholderData: keepPreviousData,
  });
  if (!enabled || !data || data.products.length + data.categories.length + data.brands.length === 0) return null;

  return (
    <View style={{ marginHorizontal: screenPadding, borderRadius: radius.lg, borderCurve: "continuous", backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, overflow: "hidden" }}>
      {data.categories.map((item) => (
        <SuggestionRow key={item.id} icon="grid-outline" title={item.name} detail={t("shop.suggestCategory")} onPress={() => onCategory(item.slug)} />
      ))}
      {data.brands.map((item) => (
        <SuggestionRow key={item.id} icon="ribbon-outline" title={item.name} detail={t("shop.suggestBrand")} onPress={() => onBrand(item.slug)} />
      ))}
      {data.products.map((item) => (
        <SuggestionRow
          key={item.id}
          image={<RemoteImage uri={item.thumbnailUrl} alt={item.name} style={{ width: 32, height: 32, borderRadius: radius.sm }} iconSize={14} />}
          title={item.name}
          detail={money(item.price)}
          onPress={() => (onClose(), router.push({ pathname: "/product/[id]", params: { id: item.id } }))}
        />
      ))}
    </View>
  );
}

function SuggestionRow({ icon, image, title, detail, onPress }: { icon?: ComponentProps<typeof Ionicons>["name"]; image?: ReactNode; title: string; detail: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 48, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, backgroundColor: pressed ? colors.overlay : "transparent" })}
    >
      {image ?? (
        <View style={{ width: 32, alignItems: "center" }}>
          <Ionicons name={icon} size={18} color={colors.textMuted} />
        </View>
      )}
      <Text variant="callout" numberOfLines={1} style={{ flex: 1 }}>
        {title}
      </Text>
      <Text variant="footnote" tone="muted">
        {detail}
      </Text>
    </Pressable>
  );
}
