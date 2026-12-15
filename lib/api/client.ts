import { API_URL } from "@/lib/config";
import { currentLanguage, translate } from "@/lib/i18n";
import { storage } from "@/lib/storage";
import type { AuthResponse, Tokens } from "./types";

const TOKENS_KEY = "store.tokens";
/** Refresh this long before the access token actually expires. */
const REFRESH_MARGIN_MS = 30_000;

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
    public issues: string[] = [],
  ) {
    super(message);
    this.name = "ApiError";
  }

  /** Message plus any per-field issues, ready to show to the customer. */
  get details(): string {
    return this.issues.length ? this.issues.join("\n") : this.message;
  }
}

/**
 * Text to show the customer for an error, always in the app's language.
 * - Network failures (status 0) already carry a translated message.
 * - 4xx responses carry the server's own message (validation, not found…), sent in the
 *   language we ask for with Accept-Language.
 * - 5xx responses and JS errors carry raw, usually English text ("Internal Server Error",
 *   "Cannot read property…"), so they get the translated fallback instead.
 */
export const errorMessage = (error: unknown, fallback = translate("common.somethingWentWrong")) => {
  if (error instanceof ApiError && error.status < 500) return error.details || fallback;
  return fallback;
};

// ---- Session tokens -------------------------------------------------------

let tokens: Tokens | null = null;
let sessionExpiredHandler: (() => void) | null = null;

export const session = {
  async load(): Promise<Tokens | null> {
    const raw = await storage.get(TOKENS_KEY);
    tokens = raw ? (JSON.parse(raw) as Tokens) : null;
    return tokens;
  },
  async set(next: Tokens | null) {
    tokens = next;
    if (next) await storage.set(TOKENS_KEY, JSON.stringify(next));
    else await storage.remove(TOKENS_KEY);
  },
  get: () => tokens,
  /** Called when the refresh token is rejected and the customer must sign in again. */
  onExpired(handler: (() => void) | null) {
    sessionExpiredHandler = handler;
  },
};

// Refresh tokens rotate and reusing an old one revokes the whole session, so
// concurrent requests must share a single in-flight refresh.
let refreshing: Promise<Tokens | null> | null = null;

function refreshTokens(): Promise<Tokens | null> {
  if (!refreshing) {
    refreshing = (async () => {
      const refreshToken = tokens?.refreshToken;
      if (!refreshToken) return null;
      let response: Response;
      try {
        response = await fetch(`${API_URL}/store/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken }),
        });
      } catch {
        // Offline: keep the session and let the request fail as a network error.
        return null;
      }
      if (!response.ok) {
        await session.set(null);
        sessionExpiredHandler?.();
        return null;
      }
      const body = (await response.json()) as AuthResponse;
      await session.set(body.tokens);
      return body.tokens;
    })().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

const expiresSoon = (t: Tokens) =>
  new Date(t.accessTokenExpiresAt).getTime() - Date.now() < REFRESH_MARGIN_MS;

// ---- Requests -------------------------------------------------------------

type QueryValue = string | number | boolean | undefined | null;

export interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  query?: Record<string, QueryValue>;
  /** Send the customer's bearer token (default true when signed in). */
  auth?: boolean;
  signal?: AbortSignal;
}

function buildUrl(path: string, query?: Record<string, QueryValue>) {
  const params = Object.entries(query ?? {})
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  return `${API_URL}${path}${params.length ? `?${params.join("&")}` : ""}`;
}

function toIssues(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((issue): issue is string => typeof issue === "string");
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, query, auth = true, signal } = options;
  const useAuth = auth && tokens !== null;
  if (useAuth && tokens && expiresSoon(tokens)) await refreshTokens();

  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  const send = () => {
    const headers: Record<string, string> = { Accept: "application/json", "Accept-Language": currentLanguage() };
    if (body !== undefined && !isForm) headers["Content-Type"] = "application/json";
    if (useAuth && tokens) headers.Authorization = `Bearer ${tokens.accessToken}`;
    return fetch(buildUrl(path, query), {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
      signal,
    });
  };

  let response: Response;
  try {
    response = await send();
    if (response.status === 401 && useAuth && (await refreshTokens())) {
      response = await send();
    }
  } catch (error) {
    if ((error as Error)?.name === "AbortError") throw error;
    throw new ApiError(translate("common.networkError"), 0, "NETWORK_ERROR");
  }

  const text = await response.text();
  const data = text ? safeJson(text) : undefined;
  if (!response.ok) {
    const payload = (data ?? {}) as { message?: string; code?: string; issues?: unknown };
    throw new ApiError(payload.message || translate("common.requestFailed", { status: response.status }), response.status, payload.code, toIssues(payload.issues));
  }
  return data as T;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
