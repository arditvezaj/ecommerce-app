import type { TextStyle } from "react-native";

/**
 * The app's single source of visual truth. Screens use components; components
 * use these tokens. Colors come in light/dark pairs and are read with
 * `useTheme()` at render time.
 */
export const palette = {
  light: {
    background: "#F7F6F3",
    surface: "#FFFFFF",
    surfaceMuted: "#EFEEEA",
    text: "#16150F",
    textMuted: "#6A6862",
    textSubtle: "#9C9A93",
    border: "#E5E3DD",
    primary: "#16150F",
    onPrimary: "#FFFFFF",
    accent: "#0F6E5C",
    accentSoft: "#E3F1EC",
    sale: "#C2410C",
    saleSoft: "#FCEBDD",
    success: "#15803D",
    warning: "#B45309",
    warningSoft: "#FDF1DC",
    danger: "#B91C1C",
    dangerSoft: "#FBE4E4",
    star: "#E8A317",
    overlay: "rgba(0,0,0,0.04)",
  },
  dark: {
    background: "#0E0E0C",
    surface: "#1A1A17",
    surfaceMuted: "#25241F",
    text: "#F3F2EE",
    textMuted: "#A6A49C",
    textSubtle: "#75736C",
    border: "#2D2C27",
    primary: "#F3F2EE",
    onPrimary: "#16150F",
    accent: "#4CC3A8",
    accentSoft: "#14302A",
    sale: "#FB923C",
    saleSoft: "#3A2314",
    success: "#4ADE80",
    warning: "#FBBF24",
    warningSoft: "#3A2E12",
    danger: "#F87171",
    dangerSoft: "#3B1A1A",
    star: "#FBBF24",
    overlay: "rgba(255,255,255,0.05)",
  },
} as const;

export type ThemeColors = { [K in keyof (typeof palette)["light"]]: string };

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

/** Horizontal padding for every screen edge. */
export const screenPadding = spacing.lg;

export const radius = {
  sm: 8,
  md: 12,
  lg: 18,
  xl: 24,
  full: 9999,
} as const;

/** Text ramp modelled on the platform text styles. Colors are applied by <Text>. */
export const typography = {
  display: { fontSize: 26, lineHeight: 32, fontWeight: "700", letterSpacing: -0.4 },
  title: { fontSize: 20, lineHeight: 25, fontWeight: "700", letterSpacing: -0.3 },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: "600" },
  body: { fontSize: 16, lineHeight: 22, fontWeight: "400" },
  callout: { fontSize: 15, lineHeight: 20, fontWeight: "500" },
  subhead: { fontSize: 14, lineHeight: 19, fontWeight: "400" },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: "400" },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: "500" },
  overline: { fontSize: 11, lineHeight: 14, fontWeight: "700", letterSpacing: 0.8, textTransform: "uppercase" },
} as const satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;

export const shadows = {
  card: "0 1px 2px rgba(20, 18, 10, 0.06)",
  raised: "0 6px 20px rgba(20, 18, 10, 0.10)",
  bar: "0 -4px 16px rgba(20, 18, 10, 0.06)",
} as const;

export const motion = { fast: 150, base: 250 } as const;
