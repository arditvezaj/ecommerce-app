import Constants, { ExecutionEnvironment } from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { Platform } from "react-native";
import { staffApi } from "@/lib/api/staff";
import { api } from "@/lib/api/store";
import { translate } from "@/lib/i18n";

let registeredToken: string | null = null;
let registeredStaffToken: string | null = null;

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

/** The Android channel pushes arrive on; its name shows in system settings, in the app language. */
async function ensureChannel() {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync("default", {
    name: translate("nav.orderUpdatesChannel"),
    importance: AndroidImportance.DEFAULT,
  });
}

/** Asks for permission and returns this device's Expo push token, or null. */
async function devicePushToken(): Promise<string | null> {
  if (!pushSupported()) return null;
  await ensureChannel();
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== "granted") ({ status } = await Notifications.requestPermissionsAsync());
  if (status !== "granted") return null;
  return (await Notifications.getExpoPushTokenAsync({ projectId: projectId() })).data;
}

/** Asks for permission and registers this device's Expo push token with the backend. Never throws. */
export async function registerForPush(): Promise<void> {
  try {
    const token = await devicePushToken();
    if (!token) return;
    await api.devices.register(token, Platform.OS as "ios" | "android");
    registeredToken = token;
  } catch (error) {
    console.warn("Push registration failed", error);
  }
}

/**
 * Pushes are written in the language a device registered with (sent as
 * Accept-Language), so after the language changes, register the tokens
 * already in use again. Asks for nothing and never throws.
 */
export async function refreshPushLanguage(): Promise<void> {
  try {
    if (!registeredToken && !registeredStaffToken) return;
    await ensureChannel();
    const platform = Platform.OS as "ios" | "android";
    if (registeredToken) await api.devices.register(registeredToken, platform);
    if (registeredStaffToken) await staffApi.devices.register(registeredStaffToken, platform);
  } catch (error) {
    console.warn("Push language update failed", error);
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

/** Registers this device for staff alerts (new orders, low stock, refund requests). Never throws. */
export async function registerStaffPush(): Promise<void> {
  try {
    const token = await devicePushToken();
    if (!token) return;
    await staffApi.devices.register(token, Platform.OS as "ios" | "android");
    registeredStaffToken = token;
  } catch (error) {
    console.warn("Staff push registration failed", error);
  }
}

/** Stops staff alerts on this device when the staff member signs out. */
export async function unregisterStaffPush(): Promise<void> {
  if (!registeredStaffToken) return;
  const token = registeredStaffToken;
  registeredStaffToken = null;
  try {
    await staffApi.devices.unregister(token);
  } catch {
    // The backend also prunes tokens Expo reports as unregistered.
  }
}

type PushData = { module?: string; targetId?: string; scope?: string } | undefined;

const pushData = (response: Notifications.NotificationResponse) => response.notification.request.content.data as PushData;

/** Order id from a tapped customer push (`data: { module: 'orders', targetId }`). */
export function orderIdFromNotification(response: Notifications.NotificationResponse): string | null {
  const data = pushData(response);
  if (data?.scope === "staff") return null;
  return data?.module === "orders" && data.targetId ? data.targetId : null;
}

/** Where a tapped staff alert leads (`data: { scope: 'staff', module, targetId }`). */
export function staffTargetFromNotification(response: Notifications.NotificationResponse): { kind: "order" | "product"; id: string } | null {
  const data = pushData(response);
  if (data?.scope !== "staff" || !data.targetId) return null;
  if (data.module === "orders") return { kind: "order", id: data.targetId };
  if (data.module === "inventory") return { kind: "product", id: data.targetId };
  return null;
}
