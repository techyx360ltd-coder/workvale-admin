import { Suspense } from "react";
import { DashboardStatsShell } from "@/components/dashboard/dashboard-stats-shell";
import { RouteAccessGuard } from "@/components/dashboard/route-access-guard";
import { Sidebar } from "@/components/dashboard/sidebar";

export const instant = false;

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DashboardStatsShell>
      <div className="flex min-h-screen bg-surface">
        <div className="sticky top-0 hidden h-screen shrink-0 overflow-hidden lg:block">
          <Sidebar />
        </div>
        <div className="min-w-0 flex-1">
          {/* Cache Components: pages that read the current time (relative
              timestamps, "last 7 days" filters) render in the browser. */}
          <Suspense fallback={null}>
            <RouteAccessGuard>{children}</RouteAccessGuard>
          </Suspense>
        </div>
      </div>
    </DashboardStatsShell>
  );
}
