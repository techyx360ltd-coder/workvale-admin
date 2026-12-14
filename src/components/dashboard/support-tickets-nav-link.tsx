"use client";

import Link from "next/link";
import { SupportIcon } from "@/components/dashboard/nav-icons";
import {
  SupportTicketUnreadBadge,
  useSupportTicketStats,
} from "@/components/dashboard/support-ticket-stats-provider";

export function SupportTicketsNavLink() {
  const { unread } = useSupportTicketStats();

  return (
    <Link
      href="/support-complaints"
      className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-white text-navy transition hover:bg-surface"
      aria-label={
        unread > 0
          ? `Support tickets, ${unread} unread`
          : "Support tickets"
      }
      title="Support & Complaints"
    >
      <SupportIcon className="h-4 w-4" />
      <SupportTicketUnreadBadge />
    </Link>
  );
}