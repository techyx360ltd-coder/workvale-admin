import { CompanyConnectorsPage } from "@/components/company-connectors/company-connectors-page";
import { Topbar } from "@/components/dashboard/topbar";

export default function Page() {
  return (
    <>
      <Topbar breadcrumb="Integrations & Services / Company Connectors" />
      <CompanyConnectorsPage />
    </>
  );
}
