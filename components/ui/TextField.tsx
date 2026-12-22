import Ionicons from "@expo/vector-icons/Ionicons";
import { useState, type ComponentProps } from "react";
import { Pressable, TextInput, View, type TextInputProps } from "react-native";
import { radius, spacing, typography } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useT } from "@/lib/i18n";
import { Text } from "./Text";

export interface TextFieldProps extends TextInputProps {
  label?: string;
  error?: string | null;
  hint?: string;
  icon?: ComponentProps<typeof Ionicons>["name"];
  /** Adds a show/hide toggle and hides the value by default. */
  password?: boolean;
}

export function TextField({ label, error, hint, icon, password, style, ...props }: TextFieldProps) {
  const { colors } = useTheme();
  const t = useT();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);

  return (
    <View style={{ gap: spacing.xs }}>
      {label ? (
        <Text variant="footnote" tone="muted" style={{ fontWeight: "600" }}>
          {label}
        </Text>
      ) : null}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.sm,
          minHeight: 50,
          paddingHorizontal: spacing.md,
          borderRadius: radius.md,
          borderCurve: "continuous",
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: error ? colors.danger : focused ? colors.text : colors.border,
        }}
      >
        {icon ? <Ionicons name={icon} size={18} color={colors.textSubtle} /> : null}
        <TextInput
          placeholderTextColor={colors.textSubtle}
          secureTextEntry={password ? hidden : undefined}
          autoCapitalize={password ? "none" : props.autoCapitalize}
          onFocus={(e) => {
            setFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            props.onBlur?.(e);
          }}
          style={[typography.body, { flex: 1, color: colors.text, paddingVertical: spacing.sm }, style]}
          {...props}
          accessibilityLabel={props.accessibilityLabel ?? label}
        />
        {password ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? t("ui.showPassword") : t("ui.hidePassword")}
            hitSlop={10}
            onPress={() => setHidden((value) => !value)}
          >
            <Ionicons name={hidden ? "eye-outline" : "eye-off-outline"} size={20} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text variant="footnote" tone="danger">
          {error}
        </Text>
      ) : hint ? (
        <Text variant="footnote" tone="subtle">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}
