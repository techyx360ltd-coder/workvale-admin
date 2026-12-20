"use client";

import {
  Suspense,
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { Sidebar } from "@/components/dashboard/sidebar";

type AdminDashboardShellContextValue = {
  openSidebar: () => void;
};

const AdminDashboardShellContext =
  createContext<AdminDashboardShellContextValue>({
    openSidebar: () => undefined,
  });

export function useAdminDashboardShell() {
  return useContext(AdminDashboardShellContext);
}

export function AdminDashboardShell({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMobileOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  return (
    <AdminDashboardShellContext.Provider
      value={{ openSidebar: () => setMobileOpen(true) }}
    >
      <div className="flex min-h-screen bg-surface">
        <div className="sticky top-0 hidden h-screen shrink-0 overflow-hidden lg:block">
          <Suspense fallback={null}>
            <Sidebar />
          </Suspense>
        </div>

        {mobileOpen ? (
          <div className="fixed inset-0 z-40 lg:hidden">
            <button
              type="button"
              className="absolute inset-0 bg-navy/40"
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
            />
            <div className="relative h-full w-[260px] shadow-[0_20px_50px_rgba(5,28,61,0.2)]">
              <Suspense fallback={null}>
                <Sidebar onNavigate={() => setMobileOpen(false)} />
              </Suspense>
            </div>
          </div>
        ) : null}

        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </AdminDashboardShellContext.Provider>
  );
}
