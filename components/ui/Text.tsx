import { Text as RNText, type TextProps } from "react-native";
import { typography, type ThemeColors, type TypographyVariant } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";

type Tone = "default" | "muted" | "subtle" | "accent" | "sale" | "danger" | "success" | "onPrimary";

const toneColor: Record<Tone, keyof ThemeColors> = {
  default: "text",
  muted: "textMuted",
  subtle: "textSubtle",
  accent: "accent",
  sale: "sale",
  danger: "danger",
  success: "success",
  onPrimary: "onPrimary",
};

export interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  tone?: Tone;
}

export function Text({ variant = "body", tone = "default", style, ...props }: AppTextProps) {
  const { colors } = useTheme();
  return <RNText style={[typography[variant], { color: colors[toneColor[tone]] }, style]} {...props} />;
}
