import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { Keyboard, Platform, View, type StyleProp, type ViewStyle } from "react-native";

/**
 * Keeps form inputs above the keyboard. Wrap a screen's form in it and give the
 * form's ScrollView `automaticallyAdjustKeyboardInsets` (see `keyboardScrollProps`).
 *
 * - iOS: the ScrollView does the work. With that prop it insets itself by the
 *   keyboard and scrolls the focused field into view, so this is a plain view.
 * - Android: the app draws edge-to-edge, so the window no longer resizes for the
 *   keyboard. This pads its own bottom by however much the keyboard covers it,
 *   measured on screen (KeyboardAvoidingView measures relative to its parent and
 *   comes up short under a header). The shrinking ScrollView keeps the focused
 *   field in view.
 */
export function KeyboardAvoider({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [padding, setPadding] = useState(0);

  useEffect(() => {
    if (Platform.OS !== "android") return;
    const show = Keyboard.addListener("keyboardDidShow", (event) => {
      ref.current?.measureInWindow((_x, y, _width, height) => {
        // Padding sits inside the box, so its measured bottom is the same with or without it.
        setPadding(Math.max(0, y + height - event.endCoordinates.screenY));
      });
    });
    const hide = Keyboard.addListener("keyboardDidHide", () => setPadding(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return (
    <View ref={ref} style={[{ flex: 1 }, style, padding ? { paddingBottom: padding } : null]}>
      {children}
    </View>
  );
}

/** Spread onto a form's ScrollView inside `KeyboardAvoider`. */
export const keyboardScrollProps = {
  automaticallyAdjustKeyboardInsets: true,
  keyboardShouldPersistTaps: "handled",
  keyboardDismissMode: Platform.OS === "ios" ? "interactive" : "on-drag",
} as const;
