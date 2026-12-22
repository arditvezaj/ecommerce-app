import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { Pressable, View } from "react-native";

import { SettingsSheet } from "@/components/settings/Sheet";
import { Text } from "@/components/ui/Text";
import { palette, radius, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { appearance, useAppearancePreference, type AppearancePreference } from "@/lib/appearance";
import { useT } from "@/lib/i18n";

/** Bottom sheet for Light / Dark / System. Each option shows a small preview of the app in that look. */
export default function AppearanceSheet() {
  const t = useT();
  const current = useAppearancePreference();
  const options: { value: AppearancePreference; label: string }[] = [
    { value: "light", label: t("nav.appearanceLight") },
    { value: "dark", label: t("nav.appearanceDark") },
    { value: "system", label: t("nav.appearanceSystem") },
  ];

  const choose = (value: AppearancePreference) => {
    if (value !== current) appearance.set(value);
    setTimeout(() => router.back(), 220);
  };

  return (
    <SettingsSheet title={t("nav.appearance")} subtitle={current === "system" ? t("nav.appearanceSystemHint") : undefined}>
      <View style={{ flexDirection: "row", gap: spacing.md }}>
        {options.map((option) => (
          <AppearanceTile key={option.value} value={option.value} label={option.label} selected={option.value === current} onPress={() => choose(option.value)} />
        ))}
      </View>
    </SettingsSheet>
  );
}

function AppearanceTile({ value, label, selected, onPress }: { value: AppearancePreference; label: string; selected: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({ flex: 1, alignItems: "center", gap: spacing.sm, opacity: pressed ? 0.7 : 1 })}
    >
      <View
        style={{
          alignSelf: "stretch",
          aspectRatio: 0.78,
          borderRadius: radius.lg,
          borderCurve: "continuous",
          borderWidth: 2,
          borderColor: selected ? colors.accent : colors.border,
          padding: 3,
        }}
      >
        <View style={{ flex: 1, borderRadius: radius.md, borderCurve: "continuous", overflow: "hidden", flexDirection: "row" }}>
          {value === "system" ? (
            <>
              <MiniScreen scheme="light" />
              <MiniScreen scheme="dark" />
            </>
          ) : (
            <MiniScreen scheme={value} />
          )}
        </View>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs }}>
        <Ionicons name={selected ? "checkmark-circle" : "ellipse-outline"} size={18} color={selected ? colors.accent : colors.textSubtle} />
        <Text variant="callout" numberOfLines={1} style={{ flexShrink: 1 }}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

/** A tiny sketch of the app (header, product cards) in the given palette. */
function MiniScreen({ scheme }: { scheme: "light" | "dark" }) {
  const c = palette[scheme];
  const bar = (width: `${number}%`, color: string = c.border) => <View style={{ width, height: 5, borderRadius: 3, backgroundColor: color }} />;
  return (
    <View style={{ flex: 1, backgroundColor: c.background, padding: 8, gap: 6, overflow: "hidden" }}>
      {bar("55%", c.textSubtle)}
      <View style={{ height: 14, borderRadius: 7, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border }} />
      <View style={{ flexDirection: "row", gap: 5, flex: 1 }}>
        {[0, 1].map((key) => (
          <View key={key} style={{ flex: 1, gap: 4 }}>
            <View style={{ flex: 1, borderRadius: 6, backgroundColor: c.surfaceMuted }} />
            {bar("80%")}
            {bar("45%", c.accent)}
          </View>
        ))}
      </View>
    </View>
  );
}
