import { Topbar } from "@/components/dashboard/topbar";
import { RevenueAnalyticsPage } from "@/components/revenue-analytics/revenue-analytics-page";

export default function Page() {
  return (
    <>
      <Topbar breadcrumb="Subscription & Revenue / Revenue Analytics" />
      <RevenueAnalyticsPage />
    </>
  );
}
