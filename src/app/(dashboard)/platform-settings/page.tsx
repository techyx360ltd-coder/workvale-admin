import { Topbar } from "@/components/dashboard/topbar";
import { PlatformSettingsPage } from "@/components/platform-settings/platform-settings-page";

export default function Page() {
  return (
    <>
      <Topbar breadcrumb="Administration / Platform Settings" />
      <PlatformSettingsPage />
    </>
  );
}
