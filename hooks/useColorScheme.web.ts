import { useSyncExternalStore } from "react";
import { useColorScheme as useRNColorScheme } from "react-native";

import { useAppearancePreference } from "@/lib/appearance";

const subscribe = () => () => {};

/**
 * Static web rendering has no color scheme, so render "light" on the server
 * and during hydration, then the customer's choice or the browser's scheme.
 */
export function useColorScheme() {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const preference = useAppearancePreference();
  const colorScheme = useRNColorScheme();
  if (!hydrated) return "light";
  return preference === "system" ? colorScheme : preference;
}
