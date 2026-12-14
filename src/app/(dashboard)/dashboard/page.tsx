import { DashboardHome } from "@/components/dashboard/dashboard-home";
import { Topbar } from "@/components/dashboard/topbar";

export const instant = false;

export default function DashboardPage() {
  return (
    <>
      <Topbar breadcrumb="Overview" />
      <DashboardHome />
    </>
  );
}
