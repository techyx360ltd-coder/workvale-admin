import { Topbar } from "@/components/dashboard/topbar";
import { VerificationDetailPage } from "@/components/verification/verification-detail-page";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function VerificationDetailsRoute({ params }: PageProps) {
  const { id } = await params;

  return (
    <>
      <Topbar breadcrumb="Business Management / Company Verification / Details" />
      <VerificationDetailPage organisationId={id} />
    </>
  );
}
