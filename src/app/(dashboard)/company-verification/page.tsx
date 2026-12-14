import { Topbar } from "@/components/dashboard/topbar";
import { CompanyVerificationPage } from "@/components/verification/company-verification-page";

export default function Page() {
  return (
    <>
      <Topbar breadcrumb="Business Management / Company Verification" />
      <CompanyVerificationPage />
    </>
  );
}
