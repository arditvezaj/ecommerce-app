import { useColorScheme as useSystemColorScheme } from "react-native";

import { useAppearancePreference } from "@/lib/appearance";

/** The scheme to render: the customer's Light/Dark choice, or the phone's setting. */
export function useColorScheme() {
  const preference = useAppearancePreference();
  const system = useSystemColorScheme();
  return preference === "system" ? system : preference;
}
