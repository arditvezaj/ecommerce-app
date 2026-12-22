import { API_URL } from "@/lib/config";
import { currentLanguage, translate } from "@/lib/i18n";
import { storage } from "@/lib/storage";
import type { Tokens } from "./types";

/** Refresh this long before the access token actually expires. */
const REFRESH_MARGIN_MS = 30_000;

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
    public issues: string[] = [],
    /** The server's stable error identifier, e.g. "coupon.expired"; the same in every language. */
    public errorKey?: string,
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
 * - 4xx responses carry the server's own message and issues (validation, not found…),
 *   which the API translates into the language we send as Accept-Language (sq, en, de, sr).
 * - 5xx responses with an `errorKey` (a refund Stripe refused, payments being down) are translated too.
 * - Other 5xx responses and JS errors carry raw, usually English text ("Internal Server Error",
 *   "Cannot read property…"), so they get the translated fallback instead.
 */
export const errorMessage = (error: unknown, fallback = translate("common.somethingWentWrong")) => {
  if (error instanceof ApiError && (error.status < 500 || error.errorKey)) return error.details || fallback;
  return fallback;
};

type QueryValue = string | number | boolean | undefined | null;

export interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  query?: Record<string, QueryValue | QueryValue[]>;
  /** Send the session's bearer token (default true when signed in). */
  auth?: boolean;
  signal?: AbortSignal;
  /** "bytes" returns the body as an ArrayBuffer (PDF downloads); errors are still read as JSON. */
  as?: "json" | "bytes";
}

/** The request never got an answer, or the server had a problem: worth trying again, and no reason to sign out. */
export const isTemporary = (error: unknown) => error instanceof ApiError && (error.status === 0 || error.status === 429 || error.status >= 500);

function buildUrl(path: string, query?: RequestOptions["query"]) {
  const params = Object.entries(query ?? {})
    .flatMap(([key, value]) => (Array.isArray(value) ? value.map((item) => [key, item] as const) : [[key, value] as const]))
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  return `${API_URL}${path}${params.length ? `?${params.join("&")}` : ""}`;
}

function toIssues(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((issue): issue is string => typeof issue === "string");
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/**
 * One signed-in session talking to the API: its stored tokens, a shared token
 * refresh, and `request`. The shopper and the staff member each get their own
 * (different storage keys and refresh endpoints), so staff mode never touches
 * the customer's session.
 */
export function createApiClient({ tokensKey, refreshPath }: { tokensKey: string; refreshPath: string }) {
  let tokens: Tokens | null = null;
  let sessionExpiredHandler: (() => void) | null = null;

  const session = {
    async load(): Promise<Tokens | null> {
      const raw = await storage.get(tokensKey);
      tokens = raw ? (JSON.parse(raw) as Tokens) : null;
      return tokens;
    },
    async set(next: Tokens | null) {
      tokens = next;
      if (next) await storage.set(tokensKey, JSON.stringify(next));
      else await storage.remove(tokensKey);
    },
    get: () => tokens,
    /** Called when the refresh token is rejected and the user must sign in again. */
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
          response = await fetch(`${API_URL}${refreshPath}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ refreshToken }),
          });
        } catch {
          // Offline: keep the session and let the request fail as a network error.
          return null;
        }
        // The server is down or busy, not refusing the token: keep the session.
        if (response.status === 429 || response.status >= 500) return null;
        if (!response.ok) {
          await session.set(null);
          sessionExpiredHandler?.();
          return null;
        }
        const body = (await response.json()) as { tokens: Tokens };
        await session.set(body.tokens);
        return body.tokens;
      })().finally(() => {
        refreshing = null;
      });
    }
    return refreshing;
  }

  const expiresSoon = (t: Tokens) => new Date(t.accessTokenExpiresAt).getTime() - Date.now() < REFRESH_MARGIN_MS;

  async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const { method = "GET", body, query, auth = true, signal, as = "json" } = options;
    const useAuth = auth && tokens !== null;
    if (useAuth && tokens && expiresSoon(tokens)) await refreshTokens();

    const isForm = typeof FormData !== "undefined" && body instanceof FormData;
    const send = () => {
      const headers: Record<string, string> = { Accept: as === "bytes" ? "*/*" : "application/json", "Accept-Language": currentLanguage() };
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

    if (as === "bytes" && response.ok) return (await response.arrayBuffer()) as T;
    const text = await response.text();
    const data = text ? safeJson(text) : undefined;
    if (!response.ok) {
      const payload = (data ?? {}) as { message?: string; code?: string; errorKey?: string; issues?: unknown };
      throw new ApiError(payload.message || translate("common.requestFailed", { status: response.status }), response.status, payload.code, toIssues(payload.issues), payload.errorKey);
    }
    return data as T;
  }

  return { session, request };
}

/** The shopper's session (`/store/*`). */
const customerClient = createApiClient({ tokensKey: "store.tokens", refreshPath: "/store/auth/refresh" });

export const session = customerClient.session;
export const request = customerClient.request;
