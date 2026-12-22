import Ionicons from "@expo/vector-icons/Ionicons";
import type { ComponentProps } from "react";
import { BlurView } from "expo-blur";
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from "expo-glass-effect";
import { ActivityIndicator, Platform, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { radius, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { Text } from "./Text";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const sizes: Record<Size, { height: number; paddingHorizontal: number; icon: number }> = {
  sm: { height: 36, paddingHorizontal: spacing.md, icon: 16 },
  md: { height: 48, paddingHorizontal: spacing.lg, icon: 18 },
  lg: { height: 56, paddingHorizontal: spacing.xl, icon: 20 },
};

export interface ButtonProps {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  icon?: ComponentProps<typeof Ionicons>["name"];
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({
  title,
  onPress,
  variant = "primary",
  size = "md",
  icon,
  loading,
  disabled,
  fullWidth,
  style,
}: ButtonProps) {
  const { colors } = useTheme();
  const palette: Record<Variant, { bg: string; fg: string; border?: string }> = {
    primary: { bg: colors.primary, fg: colors.onPrimary },
    secondary: { bg: colors.surfaceMuted, fg: colors.text },
    outline: { bg: "transparent", fg: colors.text, border: colors.border },
    ghost: { bg: "transparent", fg: colors.text },
    danger: { bg: colors.dangerSoft, fg: colors.danger },
  };
  const { bg, fg, border } = palette[variant];
  const dims = sizes[size];
  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        {
          height: dims.height,
          paddingHorizontal: dims.paddingHorizontal,
          borderRadius: radius.full,
          backgroundColor: bg,
          borderWidth: border ? 1 : 0,
          borderColor: border,
          alignItems: "center",
          justifyContent: "center",
          alignSelf: fullWidth ? "stretch" : "auto",
          opacity: disabled ? 0.45 : pressed ? 0.8 : 1,
          transform: [{ scale: pressed && !inactive ? 0.98 : 1 }],
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
          {icon ? <Ionicons name={icon} size={dims.icon} color={fg} /> : null}
          <Text variant={size === "sm" ? "footnote" : "headline"} style={{ color: fg, fontWeight: "600" }}>
            {title}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

export interface IconButtonProps {
  icon: ComponentProps<typeof Ionicons>["name"];
  label: string;
  onPress?: () => void;
  color?: string;
  size?: number;
  filled?: boolean;
  /**
   * Round glass background: real Liquid Glass on iOS 26+, a frosted blur elsewhere. In an
   * iOS 26+ native header, hide the system's shared item background (`hidesSharedBackground`)
   * so only this circle shows.
   */
  glass?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Real Liquid Glass on iOS 26+; elsewhere a frosted blur stands in. */
const liquidGlass = Platform.OS === "ios" && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

/** Round icon-only control with a required accessibility label. */
export function IconButton({ icon, label, onPress, color, size = 20, filled, glass, style }: IconButtonProps) {
  const { colors, scheme } = useTheme();
  if (glass) {
    const dims = size + 20;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        hitSlop={8}
        onPress={onPress}
        style={({ pressed }) => [{ width: dims, height: dims, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.6 : 1 }, style]}
      >
        {liquidGlass ? (
          <GlassView
            glassEffectStyle="regular"
            isInteractive
            colorScheme={scheme === "dark" ? "dark" : "light"}
            style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, borderRadius: radius.full }}
          />
        ) : (
          <BlurView
            intensity={60}
            tint={scheme === "dark" ? "systemThinMaterialDark" : "systemThinMaterialLight"}
            // Android only blurs a BlurTargetView, which a header button can't reach;
            // without one it draws no blur, so give it a frosted fill instead.
            style={{
              position: "absolute",
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              borderRadius: radius.full,
              overflow: "hidden",
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: "rgba(255,255,255,0.35)",
              backgroundColor: Platform.OS === "android" ? (scheme === "dark" ? "rgba(30,30,28,0.72)" : "rgba(255,255,255,0.78)") : undefined,
            }}
          />
        )}
        <Ionicons name={icon} size={size} color={color ?? colors.text} />
      </Pressable>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [
        {
          width: size + 20,
          height: size + 20,
          borderRadius: radius.full,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: filled ? colors.surface : "transparent",
          opacity: pressed ? 0.6 : 1,
        },
        filled ? { boxShadow: "0 2px 8px rgba(0,0,0,0.12)" } : null,
        style,
      ]}
    >
      <Ionicons name={icon} size={size} color={color ?? colors.text} />
    </Pressable>
  );
}
