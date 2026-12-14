import { AddCompanyWizard } from "@/components/companies/add-company-wizard";
import { Topbar } from "@/components/dashboard/topbar";

type PageProps = {
  searchParams: Promise<{ draftId?: string }>;
};

export default async function AddCompanyPage({ searchParams }: PageProps) {
  const { draftId } = await searchParams;

  return (
    <>
      <Topbar breadcrumb="Business Management / Companies / Add" />
      <AddCompanyWizard draftId={draftId} />
    </>
  );
}
