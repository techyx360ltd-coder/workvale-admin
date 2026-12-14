import { Topbar } from "@/components/dashboard/topbar";
import { AuditLogsPage } from "@/components/audit-logs/audit-logs-page";

export default function Page() {
  return (
    <>
      <Topbar breadcrumb="Administration / Audit Logs" />
      <AuditLogsPage />
    </>
  );
}
