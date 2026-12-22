"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { logoutRequest, pingActivity } from "@/lib/api";

/** Shared across tabs, so activity in one tab keeps the others signed in. */
const LAST_ACTIVITY_KEY = "wv_admin_last_activity";
const ACTIVITY_EVENTS = ["pointerdown", "keydown", "wheel", "touchstart", "mousemove"] as const;
const STORE_THROTTLE_MS = 5_000;
const PING_INTERVAL_MS = 60_000;
const CHECK_INTERVAL_MS = 1_000;
const WARNING_BEFORE_MS = 60_000;

/** Records activity that happens outside this tab (e.g. reading a document opened in a new tab). */
export function markActivity() {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
}

function readLastActivity() {
  const raw = Number(window.localStorage.getItem(LAST_ACTIVITY_KEY));
  return Number.isFinite(raw) && raw > 0 ? raw : Date.now();
}

export type IdleSignOutState = {
  /** Seconds until sign-out while the warning is showing, otherwise null. */
  secondsLeft: number | null;
  staySignedIn: () => void;
  signOutNow: () => void;
};

/**
 * Signs the user out after the platform idle timeout. Background polling
 * does not count; only real interaction (pointer, keyboard, scroll) does.
 * A minute before sign-out, `secondsLeft` counts down so the caller can warn.
 */
export function useIdleSignOut(
  timeoutSeconds: number | null | undefined,
): IdleSignOutState {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const signingOut = useRef(false);

  const signOut = useCallback(async () => {
    if (signingOut.current) return;
    signingOut.current = true;
    await logoutRequest();
    window.location.assign("/login?reason=idle");
  }, []);

  const staySignedIn = useCallback(() => {
    markActivity();
    setSecondsLeft(null);
    void pingActivity();
  }, []);

  useEffect(() => {
    if (!timeoutSeconds || timeoutSeconds <= 0) return;
    const timeoutMs = timeoutSeconds * 1000;
    let lastStored = 0;
    let lastPing = Date.now();

    window.localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));

    function onActivity() {
      const now = Date.now();
      if (now - lastStored > STORE_THROTTLE_MS) {
        lastStored = now;
        window.localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
      }
      setSecondsLeft(null);
      if (now - lastPing > PING_INTERVAL_MS) {
        lastPing = now;
        void pingActivity();
      }
    }

    function check() {
      if (signingOut.current) return;
      const remainingMs = timeoutMs - (Date.now() - readLastActivity());
      if (remainingMs <= 0) {
        void signOut();
        return;
      }
      setSecondsLeft(
        remainingMs <= WARNING_BEFORE_MS ? Math.ceil(remainingMs / 1000) : null,
      );
    }

    for (const event of ACTIVITY_EVENTS) {
      window.addEventListener(event, onActivity, { passive: true });
    }
    const interval = window.setInterval(check, CHECK_INTERVAL_MS);
    return () => {
      for (const event of ACTIVITY_EVENTS) {
        window.removeEventListener(event, onActivity);
      }
      window.clearInterval(interval);
    };
  }, [timeoutSeconds, signOut]);

  return {
    secondsLeft: timeoutSeconds ? secondsLeft : null,
    staySignedIn,
    signOutNow: () => void signOut(),
  };
}
