import Ionicons from "@expo/vector-icons/Ionicons";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";

import { spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { Text } from "./Text";

/** A tick box with its label. `children` go under the label, outside the pressable area (e.g. a link). */
export function Checkbox({ label, hint, checked, onChange, error, disabled, children }: { label: string; hint?: string; checked: boolean; onChange: (checked: boolean) => void; error?: string | null; disabled?: boolean; children?: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: spacing.xs }}>
      <Pressable
        accessibilityRole="checkbox"
        aria-checked={checked}
        aria-disabled={!!disabled}
        accessibilityLabel={label}
        disabled={disabled}
        hitSlop={4}
        onPress={() => onChange(!checked)}
        style={({ pressed }) => ({ flexDirection: "row", gap: spacing.md, opacity: disabled ? 0.5 : pressed ? 0.7 : 1 })}
      >
        <Ionicons name={checked ? "checkbox" : "square-outline"} size={22} color={checked ? colors.accent : error ? colors.danger : colors.textMuted} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="callout">{label}</Text>
          {hint ? (
            <Text variant="footnote" tone="muted">
              {hint}
            </Text>
          ) : null}
        </View>
      </Pressable>
      {children ? <View style={{ paddingLeft: 22 + spacing.md, alignItems: "flex-start" }}>{children}</View> : null}
      {error ? (
        <Text variant="footnote" tone="danger" style={{ paddingLeft: 22 + spacing.md }}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}
