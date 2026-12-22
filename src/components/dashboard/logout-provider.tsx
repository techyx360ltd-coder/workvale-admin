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
import { Modal } from "@/components/ui/modal";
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
  const [unreachable, setUnreachable] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let retryTimer: number | undefined;
    fetchAdminMe()
      .then(async (user) => {
        if (cancelled) return;
        if (!user || !user.isPlatformUser) {
          // Also clears a stale session marker so the proxy stops letting us in.
          await logoutRequest();
          const next = `${window.location.pathname}${window.location.search}`;
          window.location.replace(`/login?next=${encodeURIComponent(next)}`);
          return;
        }
        setUnreachable(false);
        setMe(user);
      })
      .catch(() => {
        // Temporary outage: keep the session and retry instead of signing out.
        if (cancelled) return;
        setUnreachable(true);
        retryTimer = window.setTimeout(() => setAttempt((n) => n + 1), 5_000);
      });
    return () => {
      cancelled = true;
      window.clearTimeout(retryTimer);
    };
  }, [attempt]);

  if (!me && unreachable) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-surface px-6 text-center text-sm text-muted">
        <p className="font-semibold text-navy">Can&apos;t reach the server</p>
        <p>You&apos;re still signed in. Retrying automatically…</p>
        <button
          type="button"
          onClick={() => setAttempt((n) => n + 1)}
          className="rounded-xl border border-border bg-white px-4 py-2 text-xs font-semibold text-navy hover:bg-surface"
        >
          Retry now
        </button>
      </div>
    );
  }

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
  const { secondsLeft, staySignedIn, signOutNow } =
    useIdleSignOut(timeoutSeconds);
  if (secondsLeft === null) return null;
  return (
    <Modal
      title="Are you still there?"
      size="sm"
      onClose={staySignedIn}
      footer={
        <>
          <button
            type="button"
            onClick={signOutNow}
            className="rounded-xl border border-border px-4 py-2 text-sm font-semibold text-navy hover:bg-surface"
          >
            Sign out now
          </button>
          <button
            type="button"
            onClick={staySignedIn}
            data-autofocus=""
            className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            Stay signed in
          </button>
        </>
      }
    >
      <p className="text-sm text-muted">
        For your security, you&apos;ll be signed out in{" "}
        <span className="font-semibold text-navy">
          {secondsLeft} second{secondsLeft === 1 ? "" : "s"}
        </span>{" "}
        because of inactivity.
      </p>
    </Modal>
  );
}
