import { Topbar } from "@/components/dashboard/topbar";
import { HelpPage } from "@/components/help/help-page";

export default function Page() {
  return (
    <>
      <Topbar breadcrumb="Help Center" />
      <HelpPage />
    </>
  );
}
