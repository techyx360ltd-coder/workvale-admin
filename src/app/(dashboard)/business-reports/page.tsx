import { BusinessReportsPage } from "@/components/business-reports/business-reports-page";
import { Topbar } from "@/components/dashboard/topbar";

export default function Page() {
  return (
    <>
      <Topbar breadcrumb="Reports & Analytics / Business Reports" />
      <BusinessReportsPage />
    </>
  );
}
