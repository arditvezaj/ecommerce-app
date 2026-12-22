import { useQueryClient } from "@tanstack/react-query";
import { createContext, use, useEffect, useState, type ReactNode } from "react";
import { AppState } from "react-native";
import { isTemporary } from "@/lib/api/client";
import { staffApi, staffSession, type PermissionAction, type PermissionMap, type PermissionModule, type StaffUser } from "@/lib/api/staff";
import { registerStaffPush, unregisterStaffPush } from "@/lib/push";
import { storage } from "@/lib/storage";

/** The last known staff profile and permissions, so staff mode opens without a connection. */
const USER_KEY = "staff.user";
const MODULES: PermissionModule[] = ["orders", "products", "inventory", "notifications", "support", "users"];

type Status = "loading" | "signedOut" | "signedIn";

interface StaffContextValue {
  status: Status;
  user: StaffUser | null;
  /** Mirrors the backend's check (an action, or `manage` on the module). */
  can: (module: PermissionModule, action: PermissionAction) => boolean;
  /** `twoFactorCode` is the second step, for staff who turned it on. */
  signIn: (email: string, password: string, twoFactorCode?: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const StaffContext = createContext<StaffContextValue | null>(null);

/**
 * Staff mode session (managers, workers, interns). Separate from the shopper's
 * AuthProvider: a staff member can be signed in to both, and signing out of
 * one leaves the other alone. Administrators are refused by the backend.
 */
export function StaffProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<Status>("loading");
  const [user, setUserState] = useState<StaffUser | null>(null);

  const setUser = ({ id, email, name, avatarUrl, roleName, effectivePermissions }: StaffUser) => {
    // Only what is allowed, and only the modules staff mode has: secure storage is meant for small values.
    const granted: PermissionMap = {};
    for (const module of MODULES) {
      const allowed = Object.entries(effectivePermissions[module] ?? {}).filter(([, yes]) => yes);
      if (allowed.length) granted[module] = Object.fromEntries(allowed);
    }
    const next = { id, email, name, avatarUrl, roleName, effectivePermissions: granted };
    setUserState(next);
    void storage.set(USER_KEY, JSON.stringify(next));
  };

  const reset = async () => {
    await staffSession.set(null);
    await storage.remove(USER_KEY);
    setUserState(null);
    setStatus("signedOut");
    queryClient.removeQueries({ queryKey: ["staff"] });
  };

  useEffect(() => {
    staffSession.onExpired(() => void reset());
    (async () => {
      const tokens = await staffSession.load();
      if (!tokens) return setStatus("signedOut");
      try {
        setUser(await staffApi.auth.me());
        setStatus("signedIn");
        void registerStaffPush();
      } catch (error) {
        // Offline or a server problem: go on with the last known profile. Without one there are no permissions to show.
        const saved = isTemporary(error) ? await storage.get(USER_KEY).catch(() => null) : null;
        if (!saved) return isTemporary(error) ? setStatus("signedOut") : reset();
        setUserState(JSON.parse(saved) as StaffUser);
        setStatus("signedIn");
      }
    })();
    return () => staffSession.onExpired(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // An administrator can change someone's role at any time; look again when the app comes back to the front.
  useEffect(() => {
    if (status !== "signedIn") return;
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active" && staffSession.get()) void staffApi.auth.me().then((next) => staffSession.get() && setUser(next), () => undefined);
    });
    return () => subscription.remove();
  }, [status]);

  const value: StaffContextValue = {
    status,
    user,
    can: (module, action) => {
      const actions = user?.effectivePermissions[module];
      return Boolean(actions?.manage || actions?.[action]);
    },
    signIn: async (email, password, twoFactorCode) => {
      const response = await staffApi.auth.login({ email, password, twoFactorCode });
      await staffSession.set(response.tokens);
      setUser(response.user);
      setStatus("signedIn");
      void registerStaffPush();
    },
    signOut: async () => {
      const refreshToken = staffSession.get()?.refreshToken;
      await unregisterStaffPush();
      if (refreshToken) await staffApi.auth.logout(refreshToken).catch(() => undefined);
      await reset();
    },
  };

  return <StaffContext value={value}>{children}</StaffContext>;
}

export function useStaff() {
  const context = use(StaffContext);
  if (!context) throw new Error("useStaff must be used inside StaffProvider");
  return context;
}
