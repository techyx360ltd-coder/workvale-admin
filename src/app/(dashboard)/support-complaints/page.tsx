import { Topbar } from "@/components/dashboard/topbar";
import { SupportComplaintsPage } from "@/components/support-complaints/support-complaints-page";

export default function Page() {
  return (
    <>
      <Topbar breadcrumb="Platform Operations / Support & Complaints" />
      <SupportComplaintsPage />
    </>
  );
}
