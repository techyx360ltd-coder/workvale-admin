import { DashboardStatsShell } from "@/components/dashboard/dashboard-stats-shell";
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
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </DashboardStatsShell>
  );
}
