"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useState } from "react";
import { acceptInviteRequest } from "@/lib/api";
import { toast } from "@/lib/toast";

export function AdminSetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() || null;
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) {
      toast.error("Invite link invalid", "Request a new invite from a Super Admin.");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Passwords do not match", "Re-enter the same password in both fields.");
      return;
    }
    setLoading(true);
    try {
      await acceptInviteRequest({ token, password });
      toast.success("Password set", "Sign in to the admin console.");
      router.push("/login?activated=1");
    } catch (error) {
      toast.error(
        "Unable to set password",
        error instanceof Error ? error.message : "Try again or request a new invite.",
      );
    } finally {
      setLoading(false);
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

  return (
    <form
      onSubmit={(event) => void onSubmit(event)}
      className="rounded-2xl border border-border bg-white/90 p-6 shadow-sm"
    >
      <h1 className="text-2xl font-semibold text-navy">Set your password</h1>
      <p className="mt-2 text-sm text-muted">
        Create a password to activate your WorkVale admin account.
      </p>
      <label className="mt-5 block text-sm font-medium text-navy">
        Password
        <input
          type="password"
          required
          minLength={8}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="mt-1 h-11 w-full rounded-xl border border-border px-3 text-sm"
        />
      </label>
      <label className="mt-3 block text-sm font-medium text-navy">
        Confirm password
        <input
          type="password"
          required
          minLength={8}
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          className="mt-1 h-11 w-full rounded-xl border border-border px-3 text-sm"
        />
      </label>
      <button
        type="submit"
        disabled={loading}
        className="mt-5 w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-70"
      >
        {loading ? "Saving…" : "Activate account"}
      </button>
    </form>
  );
}
