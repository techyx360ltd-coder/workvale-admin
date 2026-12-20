"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import {
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  MailIcon,
} from "@/components/icons";
import { FieldError } from "@/components/ui/field-error";
import { clearAdminSession, loginRequest, verifyMfaRequest } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  authenticatorCodeSchema,
  type CodeFormValues,
  type LoginFormValues,
  loginSchema,
} from "@/lib/validation/auth";

const buttonClass =
  "h-12 w-full rounded-xl bg-primary text-[15px] font-bold text-white transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-70";

export function LoginForm() {
  const router = useRouter();
  const [mfaToken, setMfaToken] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const credentials = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: "onTouched",
    defaultValues: { email: "", password: "" },
  });
  const codeForm = useForm<CodeFormValues>({
    resolver: zodResolver(authenticatorCodeSchema),
    mode: "onTouched",
    defaultValues: { code: "" },
  });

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

  async function onCredentials(values: LoginFormValues) {
    try {
      const result = await loginRequest(values.email, values.password);

      if (result.mfaRequired) {
        codeForm.reset({ code: "" });
        setMfaToken(result.mfaToken);
        return;
      }

      finishSignIn();
    } catch (err) {
      toast.error(
        "Login failed",
        err instanceof Error ? err.message : "Check your email and password.",
      );
    }
  }

  async function onVerify(values: CodeFormValues) {
    if (!mfaToken) return;
    try {
      await verifyMfaRequest(mfaToken, values.code);
      finishSignIn();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Try again.";
      if (/expired|invalid mfa token/i.test(message)) {
        setMfaToken(null);
        toast.error("Verification expired", "Sign in again to get a new code prompt.");
      } else {
        toast.error("Verification failed", message);
      }
    }
  }

  if (mfaToken) {
    const { errors, isSubmitting } = codeForm.formState;
    return (
      <form
        onSubmit={codeForm.handleSubmit(onVerify)}
        noValidate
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

        <div className="mt-9">
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-navy">
              Verification code
            </span>
            <input
              type="text"
              inputMode="text"
              autoComplete="one-time-code"
              autoFocus
              maxLength={20}
              placeholder="123456"
              aria-invalid={errors.code ? true : undefined}
              aria-describedby={errors.code ? "code-error" : undefined}
              className="h-12 w-full rounded-xl border border-border bg-input px-4 text-center text-lg tracking-[0.3em] text-navy outline-none transition placeholder:text-slate/55 focus:border-primary focus:ring-2 focus:ring-primary/20"
              {...codeForm.register("code")}
            />
          </label>
          <FieldError id="code-error" message={errors.code?.message} />
        </div>

        <button type="submit" disabled={isSubmitting} className={`mt-6 ${buttonClass}`}>
          {isSubmitting ? "Verifying…" : "Verify and sign in"}
        </button>
        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => setMfaToken(null)}
          className="mt-3 text-sm font-semibold text-slate transition hover:text-navy"
        >
          Back to sign in
        </button>
      </form>
    );
  }

  const { errors, isSubmitting } = credentials.formState;
  return (
    <form
      onSubmit={credentials.handleSubmit(onCredentials)}
      noValidate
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
        <div>
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-navy">
              Email address
            </span>
            <span className="relative block">
              <MailIcon className="pointer-events-none absolute top-1/2 left-3.5 h-[18px] w-[18px] -translate-y-1/2 text-slate" />
              <input
                type="email"
                autoComplete="email"
                placeholder="admin@workvale.local"
                aria-invalid={errors.email ? true : undefined}
                aria-describedby={errors.email ? "email-error" : undefined}
                className="h-12 w-full rounded-xl border border-border bg-input pr-4 pl-11 text-[15px] text-navy outline-none transition placeholder:text-slate/55 focus:border-primary focus:ring-2 focus:ring-primary/20"
                {...credentials.register("email")}
              />
            </span>
          </label>
          <FieldError id="email-error" message={errors.email?.message} />
        </div>

        <div>
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-navy">
              Password
            </span>
            <span className="relative block">
              <LockIcon className="pointer-events-none absolute top-1/2 left-3.5 h-[18px] w-[18px] -translate-y-1/2 text-slate" />
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="••••••••"
                aria-invalid={errors.password ? true : undefined}
                aria-describedby={errors.password ? "password-error" : undefined}
                className="h-12 w-full rounded-xl border border-border bg-input pr-11 pl-11 text-[15px] text-navy outline-none transition placeholder:text-slate/55 focus:border-primary focus:ring-2 focus:ring-primary/20"
                {...credentials.register("password")}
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
          <FieldError id="password-error" message={errors.password?.message} />
        </div>
      </div>

      <button type="submit" disabled={isSubmitting} className={`mt-6 ${buttonClass}`}>
        {isSubmitting ? "Logging in…" : "Log in"}
      </button>
    </form>
  );
}
