"use client";

import { LogOut } from "lucide-react";
import { ADMIN_ICON_STROKE } from "@/components/ui/admin-icon";

type LogoutModalProps = {
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function LogoutModal({ busy, onCancel, onConfirm }: LogoutModalProps) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-navy/40 animate-fade-in"
        aria-label="Cancel"
        disabled={busy}
        onClick={() => {
          if (!busy) onCancel();
        }}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="logout-modal-title"
        aria-describedby="logout-modal-description"
        className="relative w-full max-w-md rounded-2xl border border-border bg-white p-6 shadow-[0_20px_50px_rgba(5,28,61,0.2)] animate-soft-scale"
      >
        <div className="flex items-start gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#fdecee] text-danger">
            <LogOut size={20} strokeWidth={ADMIN_ICON_STROKE} aria-hidden />
          </span>
          <div className="min-w-0">
            <h3
              id="logout-modal-title"
              className="text-lg font-semibold text-navy"
            >
              Sign out of admin?
            </h3>
            <p
              id="logout-modal-description"
              className="mt-2 text-sm leading-6 text-muted"
            >
              You will be signed out of the WorkVale admin console on this
              device. Sign in again to continue managing the platform.
            </p>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="rounded-xl border border-border px-4 py-2 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
          >
            Stay signed in
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="rounded-xl bg-danger px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
          >
            {busy ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </div>
    </div>
  );
}
