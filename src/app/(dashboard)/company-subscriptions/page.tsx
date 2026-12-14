import { Topbar } from "@/components/dashboard/topbar";
import { CompanySubscriptionsPage } from "@/components/company-subscriptions/company-subscriptions-page";

export default function Page() {
  return (
    <>
      <Topbar breadcrumb="Subscription & Revenue / Company Subscriptions" />
      <CompanySubscriptionsPage />
    </>
  );
}
