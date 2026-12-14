import { Topbar } from "@/components/dashboard/topbar";
import { PlatformActivityPage } from "@/components/platform-activity/platform-activity-page";

export default function Page() {
  return (
    <>
      <Topbar breadcrumb="Platform Operations / Platform Activity" />
      <PlatformActivityPage />
    </>
  );
}
