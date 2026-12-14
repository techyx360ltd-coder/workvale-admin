import { Topbar } from "@/components/dashboard/topbar";
import { SubscriptionPlansPage } from "@/components/subscription-plans/subscription-plans-page";

export default function Page() {
  return (
    <>
      <Topbar breadcrumb="Subscription & Revenue / Subscription Plans" />
      <SubscriptionPlansPage />
    </>
  );
}
