import { useQueryClient } from "@tanstack/react-query";
import { createContext, use, useEffect, useRef, useState, type ReactNode } from "react";
import { AppState } from "react-native";
import { isTemporary, session } from "@/lib/api/client";
import { api, customerDataKeys } from "@/lib/api/store";
import type { AuthResponse, Customer, RegisterInput, SocialLoginInput } from "@/lib/api/types";
import { guestCart } from "@/lib/guestCart";
import { guestOrders } from "@/lib/guestOrders";
import { useI18n } from "@/lib/i18n";
import { refreshPushLanguage, registerForPush, unregisterPush } from "@/lib/push";
import { storage } from "@/lib/storage";

/** The last known profile, so the app opens signed in even without a connection. */
const CUSTOMER_KEY = "store.customer";

type Status = "loading" | "signedOut" | "signedIn";

interface AuthContextValue {
  status: Status;
  customer: Customer | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: RegisterInput) => Promise<void>;
  /** Sign in (or up) with a fresh Google or Apple token. */
  signInWithProvider: (input: SocialLoginInput) => Promise<void>;
  signOut: () => Promise<void>;
  /** Replace the stored customer after a profile update. */
  setCustomer: (customer: Customer) => void;
  /** Store new tokens after change-password (other sessions are revoked). */
  applyAuthResponse: (response: AuthResponse) => Promise<void>;
  /** Sign in with tokens the server already issued (e.g. after resetting a forgotten password). */
  signInWith: (response: AuthResponse) => Promise<void>;
  /** Clear local session state after the account is deleted. */
  forgetSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<Status>("loading");
  const [customer, setCustomerState] = useState<Customer | null>(null);

  const setCustomer = (next: Customer) => {
    setCustomerState(next);
    void storage.set(CUSTOMER_KEY, JSON.stringify(next));
  };

  const reset = async () => {
    await session.set(null);
    await storage.remove(CUSTOMER_KEY);
    setCustomerState(null);
    setStatus("signedOut");
    // Drop every customer-specific cache entry; the public catalog stays cached.
    for (const key of customerDataKeys) queryClient.removeQueries({ queryKey: key });
  };

  // Pushes (customer and staff) are written in the language the device registered
  // with, so tell the backend when it changes. Skips the first render.
  const { language } = useI18n();
  const pushLanguage = useRef(language);
  useEffect(() => {
    if (pushLanguage.current === language) return;
    pushLanguage.current = language;
    void refreshPushLanguage();
  }, [language]);

  // Restore the session on launch. The root layout keeps the splash up until this resolves.
  useEffect(() => {
    session.onExpired(() => void reset());
    (async () => {
      await Promise.all([guestCart.load(), guestOrders.load()]);
      const tokens = await session.load();
      if (!tokens) return setStatus("signedOut");
      try {
        setCustomer(await api.auth.me());
        setStatus("signedIn");
        void registerForPush();
      } catch (error) {
        // Offline or a server problem is no reason to sign anyone out: go on with the last known profile.
        if (!isTemporary(error)) return reset();
        const saved = await storage.get(CUSTOMER_KEY).catch(() => null);
        if (saved) setCustomerState(JSON.parse(saved) as Customer);
        setStatus("signedIn");
      }
    })();
    return () => session.onExpired(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Points, terms and profile change elsewhere too; look again whenever the app comes back to the front.
  useEffect(() => {
    if (status !== "signedIn") return;
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active" && session.get()) void api.auth.me().then((next) => session.get() && setCustomer(next), () => undefined);
    });
    return () => subscription.remove();
  }, [status]);

  const completeSignIn = async ({ customer: next, tokens }: AuthResponse) => {
    await session.set(tokens);
    setCustomer(next);
    setStatus("signedIn");
    // A verified account gets this email's guest orders attached by the server; they now show in Orders.
    // An unverified one doesn't (yet), so keep them on the device until the email is confirmed.
    if (next.emailVerified !== false) guestOrders.forgetEmail(next.email);
    const items = guestCart.toMergeItems();
    if (items.length) {
      try {
        await api.cart.merge(items);
        guestCart.clear();
      } catch {
        // Keep the guest cart so nothing is lost; the customer can retry by signing in again.
      }
    }
    queryClient.invalidateQueries({ queryKey: ["cart"] });
    void registerForPush();
  };

  const value: AuthContextValue = {
    status,
    customer,
    signIn: async (email, password) => completeSignIn(await api.auth.login({ email, password })),
    signUp: async (input) => completeSignIn(await api.auth.register(input)),
    signInWithProvider: async (input) => completeSignIn(await api.auth.social(input)),
    signInWith: completeSignIn,
    signOut: async () => {
      const refreshToken = session.get()?.refreshToken;
      await unregisterPush();
      if (refreshToken) await api.auth.logout(refreshToken).catch(() => undefined);
      await reset();
    },
    setCustomer,
    applyAuthResponse: async (response) => {
      await session.set(response.tokens);
      setCustomer(response.customer);
    },
    forgetSession: async () => {
      await unregisterPush();
      await reset();
    },
  };

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth() {
  const context = use(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
