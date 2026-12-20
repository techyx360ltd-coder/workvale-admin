import { Topbar } from "@/components/dashboard/topbar";
import { WebhooksPage } from "@/components/webhooks/webhooks-page";

export default function Page() {
  return (
    <>
      <Topbar breadcrumb="Integrations & Services / Webhooks" />
      <WebhooksPage />
    </>
  );
}
