import { CompanyDetailPage, type ProfileTab } from "@/components/companies/company-detail-page";
import { Topbar } from "@/components/dashboard/topbar";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
};

const validTabs = new Set([
  "overview",
  "information",
  "employees",
  "subscription",
  "verification",
  "activity",
  "settings",
]);

export default async function CompanyDetailsRoute({
  params,
  searchParams,
}: PageProps) {
  const { id } = await params;
  const { tab } = await searchParams;
  const initialTab = (
    tab && validTabs.has(tab) ? tab : "overview"
  ) as ProfileTab;

  return (
    <>
      <Topbar breadcrumb="Business Management / Companies / Details" />
      <CompanyDetailPage companyId={id} initialTab={initialTab} />
    </>
  );
}
