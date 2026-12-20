import { Topbar } from "@/components/dashboard/topbar";
import { AiServicesPage } from "@/components/ai-services/ai-services-page";

export default function Page() {
  return (
    <>
      <Topbar breadcrumb="Integrations & Services / AI Services" />
      <AiServicesPage />
    </>
  );
}
