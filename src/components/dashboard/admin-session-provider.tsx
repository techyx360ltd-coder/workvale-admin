"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { AdminMe } from "@/lib/api";

type AdminSessionValue = {
  me: AdminMe;
  /** True when the user holds any of the given permissions. */
  can: (...permissions: string[]) => boolean;
  isSuperAdmin: boolean;
};

const AdminSessionContext = createContext<AdminSessionValue | null>(null);

export function AdminSessionProvider({
  me,
  children,
}: {
  me: AdminMe;
  children: ReactNode;
}) {
  const granted = new Set(me.permissions ?? []);
  const isSuperAdmin = (me.roles ?? []).includes("super_admin");
  const value: AdminSessionValue = {
    me,
    isSuperAdmin,
    can: (...permissions) =>
      isSuperAdmin || permissions.some((permission) => granted.has(permission)),
  };
  return (
    <AdminSessionContext.Provider value={value}>
      {children}
    </AdminSessionContext.Provider>
  );
}

export function useAdminSession() {
  const value = useContext(AdminSessionContext);
  if (!value) {
    throw new Error("useAdminSession must be used within AdminAuthGate");
  }
  return value;
}
