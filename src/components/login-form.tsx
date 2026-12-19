"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { clearAdminSession, loginRequest, verifyMfaRequest } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  MailIcon,
} from "@/components/icons";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mfaToken, setMfaToken] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState("");

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("reason") === "idle") {
      toast.info(
        "Signed out for inactivity",
        "Sign in again to continue where you left off.",
      );
    }
  }, []);

  function finishSignIn() {
    clearAdminSession();
    toast.success("Welcome back", "You are signed in successfully.");
    const next = new URLSearchParams(window.location.search).get("next");
    router.push(next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);

    try {
      const result = await loginRequest(email.trim(), password);

      if (result.mfaRequired) {
        setMfaToken(result.mfaToken);
        setMfaCode("");
        return;
      }

      finishSignIn();
    } catch (err) {
      toast.error(
        "Login failed",
        err instanceof Error ? err.message : "Check your email and password.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function onVerifyMfa(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!mfaToken) return;
    setLoading(true);
    try {
      await verifyMfaRequest(mfaToken, mfaCode.trim());
      finishSignIn();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Try again.";
      if (/expired|invalid mfa token/i.test(message)) {
        setMfaToken(null);
        toast.error("Verification expired", "Sign in again to get a new code prompt.");
      } else {
        toast.error("Verification failed", message);
      }
    } finally {
      setLoading(false);
    }
  }

  if (mfaToken) {
    return (
      <form
        onSubmit={onVerifyMfa}
        className="animate-soft-scale delay-2 flex w-full max-w-[420px] flex-col rounded-[2rem] bg-card px-8 py-10 shadow-[0_24px_60px_rgba(5,28,61,0.14)] sm:px-10 sm:py-12"
      >
        <div className="text-center">
          <p className="font-[family-name:var(--font-syne)] text-sm font-bold tracking-wide text-primary uppercase">
            Two-step verification
          </p>
          <h1 className="mt-2 text-[1.65rem] font-bold tracking-tight text-navy sm:text-[1.85rem]">
            Enter your code
          </h1>
          <p className="mt-3 text-sm text-slate">
            Open your authenticator app and enter the 6-digit code, or use one
            of your recovery codes.
          </p>
        </div>

        <label className="mt-9 block">
          <span className="mb-2 block text-sm font-semibold text-navy">
            Verification code
          </span>
          <input
            type="text"
            name="code"
            inputMode="text"
            autoComplete="one-time-code"
            autoFocus
            required
            maxLength={20}
            value={mfaCode}
            onChange={(event) => setMfaCode(event.target.value)}
            placeholder="123456"
            className="h-12 w-full rounded-xl border border-border bg-input px-4 text-center text-lg tracking-[0.3em] text-navy outline-none transition placeholder:text-slate/55 focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </label>

        <button
          type="submit"
          disabled={loading || mfaCode.trim().length < 6}
          className="mt-6 h-12 w-full rounded-xl bg-primary text-[15px] font-bold text-white transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {loading ? "Verifying…" : "Verify and sign in"}
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={() => setMfaToken(null)}
          className="mt-3 text-sm font-semibold text-slate transition hover:text-navy"
        >
          Back to sign in
        </button>
      </form>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="animate-soft-scale delay-2 flex w-full max-w-[420px] flex-col rounded-[2rem] bg-card px-8 py-10 shadow-[0_24px_60px_rgba(5,28,61,0.14)] sm:px-10 sm:py-12"
    >
      <div className="text-center">
        <p className="font-[family-name:var(--font-syne)] text-sm font-bold tracking-wide text-primary uppercase">
          Welcome Admin
        </p>
        <h1 className="mt-2 text-[1.65rem] font-bold tracking-tight text-navy sm:text-[1.85rem]">
          Log in to your account
        </h1>
      </div>

      <div className="mt-9 space-y-5">
        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-navy">
            Email address
          </span>
          <span className="relative block">
            <MailIcon className="pointer-events-none absolute top-1/2 left-3.5 h-[18px] w-[18px] -translate-y-1/2 text-slate" />
            <input
              type="email"
              name="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="admin@workvale.local"
              className="h-12 w-full rounded-xl border border-border bg-input pr-4 pl-11 text-[15px] text-navy outline-none transition placeholder:text-slate/55 focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </span>
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-navy">
            Password
          </span>
          <span className="relative block">
            <LockIcon className="pointer-events-none absolute top-1/2 left-3.5 h-[18px] w-[18px] -translate-y-1/2 text-slate" />
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              autoComplete="current-password"
              required
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
              className="h-12 w-full rounded-xl border border-border bg-input pr-11 pl-11 text-[15px] text-navy outline-none transition placeholder:text-slate/55 focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-slate transition hover:text-navy"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeIcon className="h-[18px] w-[18px]" />
              ) : (
                <EyeOffIcon className="h-[18px] w-[18px]" />
              )}
            </button>
          </span>
        </label>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="mt-6 h-12 w-full rounded-xl bg-primary text-[15px] font-bold text-white transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {loading ? "Logging in…" : "Log in"}
      </button>
    </form>
  );
}
