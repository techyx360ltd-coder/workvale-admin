"use client";

import { ConfirmDialog } from "@/components/ui/modal";

type LogoutModalProps = {
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function LogoutModal({ busy, onCancel, onConfirm }: LogoutModalProps) {
  return (
    <ConfirmDialog
      title="Sign out of admin?"
      description="You will be signed out of the WorkVale admin console on this device. Sign in again to continue managing the platform."
      cancelLabel="Stay signed in"
      confirmLabel="Sign out"
      busyLabel="Signing out…"
      tone="danger"
      busy={busy}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}
