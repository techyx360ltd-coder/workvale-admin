import { EditCompanyPage } from "@/components/companies/edit-company-page";
import { Topbar } from "@/components/dashboard/topbar";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditCompanyRoute({ params }: PageProps) {
  const { id } = await params;

  return (
    <>
      <Topbar breadcrumb="Business Management / Companies / Edit" />
      <EditCompanyPage companyId={id} />
    </>
  );
}
