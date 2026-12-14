import { Topbar } from "@/components/dashboard/topbar";
import { UsageConsumptionPage } from "@/components/usage-consumption/usage-consumption-page";

export default function Page() {
  return (
    <>
      <Topbar breadcrumb="Platform Operations / Usage & Consumption" />
      <UsageConsumptionPage />
    </>
  );
}
