"use client";

import type { ReactNode } from "react";
import { AdminAuthGate } from "@/components/dashboard/logout-provider";
import { SupportTicketStatsProvider } from "@/components/dashboard/support-ticket-stats-provider";

export function DashboardStatsShell({ children }: { children: ReactNode }) {
  return (
    <AdminAuthGate>
      <SupportTicketStatsProvider>{children}</SupportTicketStatsProvider>
    </AdminAuthGate>
  );
}