"use client";

import { Menu } from "lucide-react";
import { useAdminDashboardShell } from "@/components/dashboard/dashboard-shell";
import { GlobalSearch } from "@/components/dashboard/global-search";
import { NotificationBell } from "@/components/dashboard/notification-bell";
import { ProfileMenu } from "@/components/dashboard/profile-menu";
import { SupportTicketsNavLink } from "@/components/dashboard/support-tickets-nav-link";
import { ADMIN_ICON_STROKE } from "@/components/ui/admin-icon";

type TopbarProps = {
  breadcrumb: string;
};

export function Topbar({ breadcrumb }: TopbarProps) {
  const { openSidebar } = useAdminDashboardShell();
  const parts = breadcrumb.split(" / ").map((part) => part.trim());

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-white/95 backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={openSidebar}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-white text-navy hover:bg-surface lg:hidden"
            aria-label="Open navigation"
          >
            <Menu size={18} strokeWidth={ADMIN_ICON_STROKE} aria-hidden />
          </button>
          <p className="min-w-0 text-sm font-medium text-muted">
            {parts.map((part, index) => {
              const isLast = index === parts.length - 1;
              return (
                <span key={`${part}-${index}`}>
                  {index > 0 ? <span className="mx-1.5 text-border">/</span> : null}
                  <span className={isLast ? "font-semibold text-navy" : undefined}>
                    {part}
                  </span>
                </span>
              );
            })}
          </p>
        </div>

        <div className="flex flex-1 items-center justify-end gap-3">
          <GlobalSearch />

          <SupportTicketsNavLink />

          <NotificationBell />

          <ProfileMenu />
        </div>
      </div>
    </header>
  );
}
