import { Topbar } from "@/components/dashboard/topbar";
import { IntegrationsPage } from "@/components/integrations/integrations-page";

export const instant = false;

export default function Page() {
  return (
    <>
      <Topbar breadcrumb="Integrations & Services / Integrations" />
      <IntegrationsPage />
    </>
  );
}
