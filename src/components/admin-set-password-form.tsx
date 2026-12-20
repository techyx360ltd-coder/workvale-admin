"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { FieldError } from "@/components/ui/field-error";
import { acceptInviteRequest } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  type PasswordFormValues,
  passwordWithConfirmSchema,
} from "@/lib/validation/auth";

export function AdminSetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() || null;

  const form = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordWithConfirmSchema(null)),
    mode: "onTouched",
    defaultValues: { password: "", confirmPassword: "" },
  });

  async function onSubmit(values: PasswordFormValues) {
    if (!token) {
      toast.error("Invite link invalid", "Request a new invite from a Super Admin.");
      return;
    }
    try {
      await acceptInviteRequest({ token, password: values.password });
      toast.success("Password set", "Sign in to the admin console.");
      router.push("/login?activated=1");
    } catch (error) {
      toast.error(
        "Unable to set password",
        error instanceof Error ? error.message : "Try again or request a new invite.",
      );
    }
  }

  if (!token) {
    return (
      <div className="rounded-2xl border border-border bg-white/90 p-6 shadow-sm">
        <h1 className="text-2xl font-semibold text-navy">Invite link invalid</h1>
        <p className="mt-2 text-sm text-muted">
          This page needs a valid invite token from your email.
        </p>
        <Link href="/login" className="mt-4 inline-block text-sm font-semibold text-primary">
          Sign in
        </Link>
      </div>
    );
  }

  const { errors, isSubmitting } = form.formState;
  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      noValidate
      className="rounded-2xl border border-border bg-white/90 p-6 shadow-sm"
    >
      <h1 className="text-2xl font-semibold text-navy">Set your password</h1>
      <p className="mt-2 text-sm text-muted">
        Create a password to activate your WorkVale admin account.
      </p>
      <div className="mt-5">
        <label className="block text-sm font-medium text-navy">
          Password
          <input
            type="password"
            autoComplete="new-password"
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={errors.password ? "password-error" : undefined}
            className="mt-1 h-11 w-full rounded-xl border border-border px-3 text-sm"
            {...form.register("password")}
          />
        </label>
        <FieldError id="password-error" message={errors.password?.message} />
      </div>
      <div className="mt-3">
        <label className="block text-sm font-medium text-navy">
          Confirm password
          <input
            type="password"
            autoComplete="new-password"
            aria-invalid={errors.confirmPassword ? true : undefined}
            aria-describedby={errors.confirmPassword ? "confirmPassword-error" : undefined}
            className="mt-1 h-11 w-full rounded-xl border border-border px-3 text-sm"
            {...form.register("confirmPassword")}
          />
        </label>
        <FieldError id="confirmPassword-error" message={errors.confirmPassword?.message} />
      </div>
      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-5 w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-70"
      >
        {isSubmitting ? "Saving…" : "Activate account"}
      </button>
    </form>
  );
}
