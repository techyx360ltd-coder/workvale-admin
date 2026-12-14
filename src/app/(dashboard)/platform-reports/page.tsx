import { Topbar } from "@/components/dashboard/topbar";
import { PlatformReportsPage } from "@/components/platform-reports/platform-reports-page";

export default function Page() {
  return (
    <>
      <Topbar breadcrumb="Reports & Analytics / Platform Reports" />
      <PlatformReportsPage />
    </>
  );
}
