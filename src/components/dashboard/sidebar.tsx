"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import {
  BuildingIcon,
  ChartIcon,
  GridIcon,
  OpsIcon,
  PlugIcon,
  SettingsIcon,
  ShieldIcon,
  WalletIcon,
} from "@/components/dashboard/nav-icons";
import { SupportTicketUnreadBadge } from "@/components/dashboard/support-ticket-stats-provider";
import { ADMIN_ICON_STROKE } from "@/components/ui/admin-icon";
import { useAdminSession } from "@/components/dashboard/admin-session-provider";
import { useLogout } from "@/components/dashboard/logout-provider";
import {
  adminFooterLinks,
  findSectionIdForPath,
  visibleAdminNavSections,
} from "@/lib/admin-nav";

const sectionIcons = {
  overview: GridIcon,
  "business-management": BuildingIcon,
  "subscription-revenue": WalletIcon,
  "platform-operations": OpsIcon,
  "integrations-services": PlugIcon,
  "reports-analytics": ChartIcon,
  administration: ShieldIcon,
} as const;

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <ChevronDown
      className={`h-4 w-4 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`}
      strokeWidth={ADMIN_ICON_STROKE}
      aria-hidden
    />
  );
}

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { requestLogout } = useLogout();
  const { can } = useAdminSession();
  const navSections = visibleAdminNavSections(can);
  const [openSectionId, setOpenSectionId] = useState(() =>
    findSectionIdForPath(pathname),
  );

  useEffect(() => {
    setOpenSectionId(findSectionIdForPath(pathname));
  }, [pathname]);

  function toggleSection(sectionId: string) {
    setOpenSectionId((current) => (current === sectionId ? "" : sectionId));
  }

  return (
    <aside className="flex h-full w-[260px] shrink-0 flex-col overflow-hidden border-r border-border bg-white">
      <div className="shrink-0 px-5 pt-6 pb-4">
        <Link href="/dashboard" onClick={onNavigate} className="mb-5 block">
          <Image
            src="/workvale-logo.png"
            alt="WorkVale"
            width={180}
            height={48}
            className="h-10 w-auto"
            priority
          />
        </Link>
        <div className="h-px w-full bg-border" />
      </div>

      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain px-3 py-2">
        {navSections.map((section) => {
          const open = openSectionId === section.id;
          const isLeafLink = Boolean(section.href) && section.items.length === 0;
          const sectionHasActive = isLeafLink
            ? pathname === section.href
            : section.items.some((item) => item.href === pathname);
          const Icon =
            sectionIcons[section.id as keyof typeof sectionIcons] ?? SettingsIcon;
          const rowClass = `flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] font-semibold transition hover:bg-surface ${
            sectionHasActive
              ? "bg-[#e8f9ea] text-primary"
              : "text-navy hover:text-navy"
          }`;

          if (isLeafLink && section.href) {
            return (
              <Link
                key={section.id}
                href={section.href}
                onClick={onNavigate}
                className={rowClass}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{section.label}</span>
              </Link>
            );
          }

          return (
            <div key={section.id} className="rounded-xl">
              <button
                type="button"
                onClick={() => toggleSection(section.id)}
                aria-expanded={open}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition hover:bg-surface ${
                  sectionHasActive ? "text-primary" : "text-navy"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate text-[13px] font-semibold">
                    {section.label}
                  </span>
                </span>
                <ChevronIcon open={open} />
              </button>

              {open ? (
                <ul className="mt-1 mb-2 ml-3 space-y-0.5 border-l border-border pl-2">
                  {section.items.map((item) => {
                    const active = pathname === item.href;
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={onNavigate}
                          className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-medium transition ${
                            active
                              ? "bg-[#e8f9ea] text-primary"
                              : "text-navy/70 hover:bg-surface hover:text-navy"
                          }`}
                        >
                          <span className="truncate">{item.label}</span>
                          {item.href === "/support-complaints" ? (
                            <SupportTicketUnreadBadge
                              inline
                              className="shrink-0"
                            />
                          ) : null}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </div>
          );
        })}
      </nav>

      <div className="shrink-0 space-y-1 border-t border-border px-3 py-4">
        {adminFooterLinks.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`block rounded-xl px-3 py-2.5 text-[13px] font-medium transition ${
                active
                  ? "bg-[#e8f9ea] text-primary"
                  : "text-navy/75 hover:bg-surface hover:text-navy"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={requestLogout}
          className="block w-full rounded-xl px-3 py-2.5 text-left text-[13px] font-medium text-danger transition hover:bg-[#fdecee]"
        >
          Sign Out
        </button>
      </div>
    </aside>
  );
}
