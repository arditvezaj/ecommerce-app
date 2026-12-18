import { useQueryClient } from "@tanstack/react-query";
import { createContext, use, useEffect, useState, type ReactNode } from "react";
import { staffApi, staffSession, type PermissionAction, type PermissionModule, type StaffUser } from "@/lib/api/staff";
import { registerStaffPush, unregisterStaffPush } from "@/lib/push";

type Status = "loading" | "signedOut" | "signedIn";

interface StaffContextValue {
  status: Status;
  user: StaffUser | null;
  /** Mirrors the backend's check (an action, or `manage` on the module). */
  can: (module: PermissionModule, action: PermissionAction) => boolean;
  signIn: (email: string, password: string) => Promise<void>;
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
  const [user, setUser] = useState<StaffUser | null>(null);

  const reset = async () => {
    await staffSession.set(null);
    setUser(null);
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
      } catch {
        await reset();
      }
    })();
    return () => staffSession.onExpired(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value: StaffContextValue = {
    status,
    user,
    can: (module, action) => {
      const actions = user?.effectivePermissions[module];
      return Boolean(actions?.manage || actions?.[action]);
    },
    signIn: async (email, password) => {
      const response = await staffApi.auth.login({ email, password });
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
