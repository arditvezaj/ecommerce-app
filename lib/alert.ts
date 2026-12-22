import { Alert, Platform, type AlertButton } from "react-native";

/**
 * `Alert.alert` that also works on web, where React Native's version does nothing:
 * one button (or none) becomes `window.alert`, a choice becomes `window.confirm`,
 * with "OK" running the action and "Cancel" the cancel button.
 */
export function showAlert(title: string, message?: string, buttons?: AlertButton[]) {
  if (Platform.OS !== "web") return Alert.alert(title, message, buttons);
  const text = [title, message].filter(Boolean).join("\n\n");
  const cancel = buttons?.find((button) => button.style === "cancel");
  const action = buttons?.find((button) => button !== cancel);
  if (!action || !cancel) {
    window.alert(text);
    (action ?? cancel)?.onPress?.();
  } else if (window.confirm(text)) action.onPress?.();
  else cancel.onPress?.();
}
