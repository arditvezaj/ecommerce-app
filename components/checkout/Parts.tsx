import Ionicons from "@expo/vector-icons/Ionicons";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { radius, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";

/** A titled card holding checkout options (addresses, delivery, payment, items). */
export function Group({ title, children, action }: { title: string; children: ReactNode; action?: { label: string; onPress: () => void } }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
        <Text variant="overline" tone="muted">
          {title}
        </Text>
        {action ? (
          <Pressable accessibilityRole="button" hitSlop={8} onPress={action.onPress}>
            <Text variant="footnote" tone="accent" style={{ fontWeight: "600" }}>
              {action.label}
            </Text>
          </Pressable>
        ) : null}
      </View>
      <View style={{ backgroundColor: colors.surface, borderRadius: radius.lg, borderCurve: "continuous", overflow: "hidden" }}>{children}</View>
    </View>
  );
}

/** One radio row inside a Group. */
export function Option({ title, subtitle, value, selected, onPress, first, disabled }: { title: string; subtitle?: string; value?: string; selected: boolean; onPress: () => void; first?: boolean; disabled?: boolean }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      aria-checked={selected}
      aria-disabled={!!disabled}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg, borderTopWidth: first ? 0 : 0.5, borderTopColor: colors.border, backgroundColor: pressed ? colors.overlay : "transparent", opacity: disabled ? 0.5 : 1 })}
    >
      <Ionicons name={selected ? "radio-button-on" : "radio-button-off"} size={22} color={selected ? colors.text : colors.textSubtle} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="callout">{title}</Text>
        {subtitle ? (
          <Text variant="footnote" tone="muted">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value ? <Text variant="callout">{value}</Text> : null}
    </Pressable>
  );
}
