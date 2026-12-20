import { Suspense } from "react";
import { AdminDashboardShell } from "@/components/dashboard/dashboard-shell";
import { DashboardStatsShell } from "@/components/dashboard/dashboard-stats-shell";
import { RouteAccessGuard } from "@/components/dashboard/route-access-guard";

export const instant = false;

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DashboardStatsShell>
      <AdminDashboardShell>
        {/* Cache Components: pages that read the current time (relative
            timestamps, "last 7 days" filters) render in the browser. */}
        <Suspense fallback={null}>
          <RouteAccessGuard>{children}</RouteAccessGuard>
        </Suspense>
      </AdminDashboardShell>
    </DashboardStatsShell>
  );
}
