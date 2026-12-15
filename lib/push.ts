import Constants, { ExecutionEnvironment } from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { Platform } from "react-native";
import { api } from "@/lib/api/store";
import { translate } from "@/lib/i18n";

let registeredToken: string | null = null;

/**
 * Remote push needs a real device, an EAS project id, and (on Android since
 * SDK 55) a development build rather than Expo Go.
 */
function pushSupported(): boolean {
  if (Platform.OS === "web" || !Device.isDevice) return false;
  if (Platform.OS === "android" && Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return false;
  return Boolean(projectId());
}

function projectId(): string | undefined {
  return Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
}

/** Asks for permission and registers this device's Expo push token with the backend. Never throws. */
export async function registerForPush(): Promise<void> {
  if (!pushSupported()) return;
  try {
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: translate("nav.orderUpdatesChannel"),
        importance: AndroidImportance.DEFAULT,
      });
    }
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== "granted") ({ status } = await Notifications.requestPermissionsAsync());
    if (status !== "granted") return;

    const token = (await Notifications.getExpoPushTokenAsync({ projectId: projectId() })).data;
    await api.devices.register(token, Platform.OS as "ios" | "android");
    registeredToken = token;
  } catch (error) {
    console.warn("Push registration failed", error);
  }
}

/** Removes the device token on sign-out so the next user doesn't get this customer's pushes. */
export async function unregisterPush(): Promise<void> {
  if (!registeredToken) return;
  const token = registeredToken;
  registeredToken = null;
  try {
    await api.devices.unregister(token);
  } catch {
    // The backend also prunes tokens Expo reports as unregistered.
  }
}

/** Order id from a tapped push (`data: { module: 'orders', targetId }`). */
export function orderIdFromNotification(response: Notifications.NotificationResponse): string | null {
  const data = response.notification.request.content.data as { module?: string; targetId?: string } | undefined;
  return data?.module === "orders" && data.targetId ? data.targetId : null;
}
