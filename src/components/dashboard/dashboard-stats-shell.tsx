"use client";

import type { ReactNode } from "react";
import { AdminAuthGate } from "@/components/dashboard/logout-provider";
import { RealtimeProvider } from "@/components/dashboard/realtime-provider";
import { SupportTicketStatsProvider } from "@/components/dashboard/support-ticket-stats-provider";

export function DashboardStatsShell({ children }: { children: ReactNode }) {
  return (
    <AdminAuthGate>
      <RealtimeProvider>
        <SupportTicketStatsProvider>{children}</SupportTicketStatsProvider>
      </RealtimeProvider>
    </AdminAuthGate>
  );
}