import { palette, type ThemeColors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/useColorScheme";

export function useTheme(): { colors: ThemeColors; scheme: "light" | "dark" } {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return { colors: palette[scheme], scheme };
}
