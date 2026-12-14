import { Topbar } from "@/components/dashboard/topbar";
import { SecurityAccessPage } from "@/components/security-access/security-access-page";

export default function Page() {
  return (
    <>
      <Topbar breadcrumb="Administration / Security & Access Control" />
      <SecurityAccessPage />
    </>
  );
}
