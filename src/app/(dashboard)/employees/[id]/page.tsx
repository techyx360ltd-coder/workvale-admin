import { Suspense } from "react";
import { Topbar } from "@/components/dashboard/topbar";
import { EmployeeDetailPage } from "@/components/employees/employee-detail-page";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function Page({ params }: PageProps) {
  const { id } = await params;

  return (
    <>
      <Topbar breadcrumb="Business Management / Employees / Profile" />
      <Suspense
        fallback={
          <div className="px-6 pt-8 text-sm text-muted">Loading employee…</div>
        }
      >
        <EmployeeDetailPage employeeId={id} />
      </Suspense>
    </>
  );
}
