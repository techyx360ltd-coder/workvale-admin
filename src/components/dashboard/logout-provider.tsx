"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { LogoutModal } from "@/components/dashboard/logout-modal";
import { AdminSessionProvider } from "@/components/dashboard/admin-session-provider";
import { type AdminMe, fetchAdminMe, logoutRequest } from "@/lib/api";
import { toast } from "@/lib/toast";
import { useIdleSignOut } from "@/lib/use-idle-sign-out";

type LogoutContextValue = {
  requestLogout: () => void;
};

const LogoutContext = createContext<LogoutContextValue | null>(null);

export function useLogout() {
  const value = useContext(LogoutContext);
  if (!value) {
    throw new Error("useLogout must be used within LogoutProvider");
  }
  return value;
}

export function LogoutProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !busy) {
        setOpen(false);
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, busy]);

  const requestLogout = useCallback(() => {
    setOpen(true);
  }, []);

  const confirmLogout = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    try {
      await logoutRequest();
      toast.success("Signed out", "You have been signed out of admin.");
      window.location.href = "/login";
    } catch {
      toast.error("Sign out failed", "Clearing this session and sending you to login.");
      window.location.href = "/login";
    }
  }, [busy]);

  const value = useMemo(() => ({ requestLogout }), [requestLogout]);

  return (
    <LogoutContext.Provider value={value}>
      {children}
      {open ? (
        <LogoutModal
          busy={busy}
          onCancel={() => {
            if (!busy) setOpen(false);
          }}
          onConfirm={() => {
            void confirmLogout();
          }}
        />
      ) : null}
    </LogoutContext.Provider>
  );
}

export function AdminAuthGate({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<AdminMe | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchAdminMe().then(async (user) => {
      if (cancelled) return;
      if (!user || !user.isPlatformUser) {
        // Also clears a stale session marker so the proxy stops letting us in.
        await logoutRequest();
        const next = `${window.location.pathname}${window.location.search}`;
        window.location.replace(`/login?next=${encodeURIComponent(next)}`);
        return;
      }
      setMe(user);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!me) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface text-sm text-muted">
        Checking session…
      </div>
    );
  }

  return (
    <AdminSessionProvider me={me}>
      <IdleSignOut timeoutSeconds={me.sessionIdleTimeoutSeconds} />
      <LogoutProvider>{children}</LogoutProvider>
    </AdminSessionProvider>
  );
}

function IdleSignOut({ timeoutSeconds }: { timeoutSeconds?: number | null }) {
  useIdleSignOut(timeoutSeconds);
  return null;
}
