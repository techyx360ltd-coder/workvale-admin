import { BusinessCategoriesPage } from "@/components/business-categories/business-categories-page";
import { Topbar } from "@/components/dashboard/topbar";

export default function Page() {
  return (
    <>
      <Topbar breadcrumb="Business Management / Business Categories" />
      <BusinessCategoriesPage />
    </>
  );
}
