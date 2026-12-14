import { Topbar } from "@/components/dashboard/topbar";

export default function ProfilePage() {
  return (
    <>
      <Topbar breadcrumb="Account / Profile" />
      <div className="px-6 pt-8 pb-8 lg:px-8">
        <div className="rounded-2xl border border-border bg-white p-8 text-center shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          <h1 className="text-xl font-bold text-navy">Profile</h1>
          <p className="mt-2 text-sm text-muted">
            Demo placeholder — account settings come next.
          </p>
        </div>
      </div>
    </>
  );
}
