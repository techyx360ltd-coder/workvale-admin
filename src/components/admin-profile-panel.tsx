"use client";

import { FormEvent, useState } from "react";
import { useAdminSession } from "@/components/dashboard/admin-session-provider";
import { updateAdminMe } from "@/lib/api";
import { toast } from "@/lib/toast";

export function AdminProfilePanel() {
  const { me } = useAdminSession();
  const [firstName, setFirstName] = useState(me.firstName ?? "");
  const [lastName, setLastName] = useState(me.lastName ?? "");
  const [saving, setSaving] = useState(false);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!firstName.trim() || !lastName.trim()) {
      toast.error("Name required", "Enter both first name and last name.");
      return;
    }
    setSaving(true);
    try {
      await updateAdminMe({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
      });
      toast.success("Profile updated", "Your admin profile has been saved.");
    } catch (err) {
      toast.error(
        "Update failed",
        err instanceof Error ? err.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSave(e)}
      className="rounded-2xl border border-border bg-white p-6 shadow-[0_8px_24px_rgba(5,28,61,0.04)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2 className="text-base font-semibold text-navy">Profile</h2>
          <p className="mt-0.5 text-sm text-muted">
            Your platform account details and assigned roles.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(me.roles ?? []).map((role) => (
            <span
              key={role}
              className="rounded-full bg-[#e8f9ea] px-2.5 py-0.5 text-xs font-semibold text-primary"
            >
              {role.replaceAll("_", " ")}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-navy">
            First name
          </span>
          <input
            type="text"
            required
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            className="h-10 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-navy outline-none focus:border-primary focus:bg-white"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-navy">
            Last name
          </span>
          <input
            type="text"
            required
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            className="h-10 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-navy outline-none focus:border-primary focus:bg-white"
          />
        </label>
        <label className="block sm:col-span-2">
          <span className="mb-1.5 block text-xs font-semibold text-navy">
            Email address
          </span>
          <input
            type="email"
            disabled
            value={me.email}
            className="h-10 w-full rounded-xl border border-border bg-surface/60 px-3.5 text-sm text-muted"
          />
        </label>
      </div>

      <div className="mt-5 flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save profile"}
        </button>
      </div>
    </form>
  );
}
