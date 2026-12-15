import { useSyncExternalStore } from "react";
import { Appearance, Platform } from "react-native";

import { storage } from "@/lib/storage";

/** The customer's choice: follow the phone, or force light/dark. */
export type AppearancePreference = "system" | "light" | "dark";

const STORAGE_KEY = "appearance";
const listeners = new Set<() => void>();
let preference: AppearancePreference = "system";

function apply(next: AppearancePreference) {
  // On native this also switches system UI the app draws (alerts, action sheets,
  // keyboard, native headers and the glass tab bar), and RN's useColorScheme follows.
  if (Platform.OS !== "web") Appearance.setColorScheme(next === "system" ? "unspecified" : next);
}

export const appearance = {
  get: () => preference,
  set(next: AppearancePreference) {
    preference = next;
    apply(next);
    listeners.forEach((listener) => listener());
    void storage.set(STORAGE_KEY, next);
  },
  /** Restore the saved choice; call once at startup, before hiding the splash. */
  async load() {
    const stored = await storage.get(STORAGE_KEY).catch(() => null);
    if (stored === "light" || stored === "dark" || stored === "system") {
      preference = stored;
      apply(stored);
      listeners.forEach((listener) => listener());
    }
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

export function useAppearancePreference() {
  return useSyncExternalStore(appearance.subscribe, appearance.get, () => "system" as const);
}
