import { useSafeAreaInsets } from "react-native-safe-area-context";
import { spacing } from "@/constants/theme";

/**
 * Bottom padding for scrolling content on stack screens, which draw under the
 * home indicator / navigation bar: the safe-area inset plus breathing room so
 * the last item is never cut off.
 */
export function useBottomPadding(extra: number = spacing.xxl) {
  return useSafeAreaInsets().bottom + extra;
}
