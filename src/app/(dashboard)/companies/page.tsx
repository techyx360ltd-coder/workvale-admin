import { CompaniesPage } from "@/components/companies/companies-page";
import { Topbar } from "@/components/dashboard/topbar";

export default function Page() {
  return (
    <>
      <Topbar breadcrumb="Business Management / Companies" />
      <CompaniesPage />
    </>
  );
}
