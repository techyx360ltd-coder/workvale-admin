import { Topbar } from "@/components/dashboard/topbar";
import { EmployeesPage } from "@/components/employees/employees-page";

export default function Page() {
  return (
    <>
      <Topbar breadcrumb="Business Management / Employees" />
      <EmployeesPage />
    </>
  );
}
