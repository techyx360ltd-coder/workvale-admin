import { Topbar } from "@/components/dashboard/topbar";
import { PlatformInvoicesPage } from "@/components/platform-invoices/platform-invoices-page";

export default function Page() {
  return (
    <>
      <Topbar breadcrumb="Subscription & Revenue / Platform Invoices" />
      <PlatformInvoicesPage />
    </>
  );
}
