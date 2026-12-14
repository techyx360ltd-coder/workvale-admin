import { Topbar } from "@/components/dashboard/topbar";
import { FinancialReportsPage } from "@/components/financial-reports/financial-reports-page";

export default function Page() {
  return (
    <>
      <Topbar breadcrumb="Reports & Analytics / Financial Reports" />
      <FinancialReportsPage />
    </>
  );
}
