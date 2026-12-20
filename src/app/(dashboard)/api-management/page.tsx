import { Topbar } from "@/components/dashboard/topbar";
import { ApiManagementPage } from "@/components/api-management/api-management-page";

export default function Page() {
  return (
    <>
      <Topbar breadcrumb="Integrations & Services / API Management" />
      <ApiManagementPage />
    </>
  );
}
