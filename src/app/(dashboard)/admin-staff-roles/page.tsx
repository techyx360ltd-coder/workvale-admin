import { AdminStaffRolesPage } from "@/components/admin-staff-roles/admin-staff-roles-page";
import { Topbar } from "@/components/dashboard/topbar";

export default function Page() {
  return (
    <>
      <Topbar breadcrumb="Administration / Admin Staff & Roles" />
      <AdminStaffRolesPage />
    </>
  );
}
