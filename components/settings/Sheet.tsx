import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { radius, screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useTheme } from "@/hooks/useTheme";
import type { Language } from "@/lib/i18n";
import { LANGUAGES, useI18n, useT } from "@/lib/i18n";

/**
 * Body of a settings bottom sheet (a `formSheet` route sized to its content): title,
 * close button and the options. No flex: 1 here, or the sheet can't measure itself.
 */
export function SettingsSheet({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const { colors } = useTheme();
  const t = useT();
  const bottomPadding = useBottomPadding(spacing.lg);
  return (
    <View style={{ paddingHorizontal: screenPadding, paddingTop: spacing.xl, paddingBottom: bottomPadding, gap: spacing.lg }}>
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: spacing.md }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="title">{title}</Text>
          {subtitle ? (
            <Text variant="subhead" tone="muted">
              {subtitle}
            </Text>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("common.close")}
          hitSlop={8}
          onPress={() => router.back()}
          style={({ pressed }) => ({
            width: 32,
            height: 32,
            borderRadius: radius.full,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: colors.surfaceMuted,
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <Ionicons name="close" size={18} color={colors.textMuted} />
        </Pressable>
      </View>
      {children}
    </View>
  );
}

/** A selectable card: leading visual, title (+ optional subtitle) and a check when selected. */
export function OptionCard({
  leading,
  title,
  subtitle,
  selected,
  onPress,
}: {
  leading: ReactNode;
  title: string;
  subtitle?: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.md,
        padding: spacing.md,
        paddingRight: spacing.lg,
        borderRadius: radius.lg,
        borderCurve: "continuous",
        backgroundColor: selected ? colors.accentSoft : colors.surface,
        borderWidth: 1.5,
        borderColor: selected ? colors.accent : colors.border,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      {leading}
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="headline">{title}</Text>
        {subtitle ? (
          <Text variant="footnote" tone="muted">
            {subtitle}
          </Text>
        ) : null}
      </View>
      <Ionicons name={selected ? "checkmark-circle" : "ellipse-outline"} size={24} color={selected ? colors.accent : colors.textSubtle} />
    </Pressable>
  );
}

/** Small pill (flag + language name) that opens the language sheet; for screens with no settings list, like sign-in. */
export function LanguageButton() {
  const { colors } = useTheme();
  const { t, language } = useI18n();
  const item = LANGUAGES.find((entry) => entry.code === language);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t("nav.language")}: ${item?.name ?? language}`}
      hitSlop={6}
      onPress={() => router.push("/settings/language")}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.xs,
        height: 34,
        paddingLeft: spacing.xs,
        paddingRight: spacing.sm,
        borderRadius: radius.full,
        backgroundColor: colors.surfaceMuted,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <LanguageBadge language={language} size={24} />
      <Text variant="footnote" style={{ fontWeight: "600" }}>
        {item?.name ?? language}
      </Text>
      <Ionicons name="chevron-down" size={14} color={colors.textMuted} />
    </Pressable>
  );
}

/** Flag for a language; Serbian has no flag and shows "Sr" instead. */
export function LanguageBadge({ language, size = 40 }: { language: Language; size?: number }) {
  const { colors } = useTheme();
  const item = LANGUAGES.find((entry) => entry.code === language);
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      {item?.flag ? (
        <Text style={{ fontSize: size * 0.7, lineHeight: size * 0.9 }} accessible={false}>
          {item.flag}
        </Text>
      ) : (
        <Text style={{ fontSize: size * 0.45, fontWeight: "700", color: colors.text }} accessible={false}>
          {item?.short ?? language}
        </Text>
      )}
    </View>
  );
}
