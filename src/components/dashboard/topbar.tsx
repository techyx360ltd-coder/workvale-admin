import { NotificationBell } from "@/components/dashboard/notification-bell";
import { ProfileMenu } from "@/components/dashboard/profile-menu";
import { SupportTicketsNavLink } from "@/components/dashboard/support-tickets-nav-link";
import { SearchIcon } from "@/components/dashboard/nav-icons";

type TopbarProps = {
  breadcrumb: string;
};

export function Topbar({ breadcrumb }: TopbarProps) {
  const parts = breadcrumb.split(" / ").map((part) => part.trim());

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-white/95 backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 lg:px-8">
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

        <div className="flex flex-1 items-center justify-end gap-3">
          <label className="relative hidden min-w-[220px] max-w-md flex-1 md:block lg:max-w-sm">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              placeholder="Search organisations, invites…"
              className="h-10 w-full rounded-xl border border-border bg-surface pr-14 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
            />
            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 rounded-md bg-white px-1.5 py-0.5 text-[11px] font-medium text-muted">
              ⌘ K
            </span>
          </label>

          <SupportTicketsNavLink />

          <NotificationBell />

          <ProfileMenu />
        </div>
      </div>
    </header>
  );
}
