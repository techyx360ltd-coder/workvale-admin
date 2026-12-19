import { AccountSecurityPanel } from "@/components/account-security-panel";
import { AdminProfilePanel } from "@/components/admin-profile-panel";
import { Topbar } from "@/components/dashboard/topbar";

export default function ProfilePage() {
  return (
    <>
      <Topbar breadcrumb="Account / Profile & Security" />
      <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
        <div className="max-w-3xl">
          <h1 className="text-2xl font-bold text-navy">Profile &amp; Security</h1>
          <p className="mt-1.5 text-sm text-muted">
            Your platform account details, two-step verification, signed-in
            devices, and recent sign-ins.
          </p>
        </div>
        <AdminProfilePanel />
        <AccountSecurityPanel />
      </div>
    </>
  );
}
