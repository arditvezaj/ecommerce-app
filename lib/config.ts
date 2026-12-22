import Constants from "expo-constants";
import { Platform } from "react-native";

const DEFAULT_PORT = 4000;

/**
 * Host of the machine running the dev server, e.g. "192.168.1.20" from
 * "192.168.1.20:8081". On a phone `localhost` is the phone itself, so in
 * development we reach the backend on the same machine that serves Metro.
 */
function devMachineHost(): string | undefined {
  const hostUri = Constants.expoConfig?.hostUri;
  return hostUri ? hostUri.split(":")[0] : undefined;
}

function resolveApiUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/+$/, "");
  if (Platform.OS === "web") return `http://localhost:${DEFAULT_PORT}`;
  const host = devMachineHost();
  return `http://${host ?? "localhost"}:${DEFAULT_PORT}`;
}

export const API_URL = resolveApiUrl();

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "0.0.0.0"]);

/**
 * Makes URLs from the API (images, signed download links) reachable from the
 * device: relative paths get the API origin, and URLs pointing at the
 * backend's `localhost` are rewritten to the API host the app actually talks to.
 */
export function resolveServerUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith("/")) return `${API_URL}${url}`;
  const match = url.match(/^(https?:)\/\/([^/:]+)(:\d+)?(\/.*)?$/i);
  if (match && LOCAL_HOSTS.has(match[2].toLowerCase())) {
    return `${API_URL}${match[4] ?? ""}`;
  }
  return url;
}

/** Image URLs follow the same rules as any other server URL. */
export const resolveImageUrl = resolveServerUrl;
