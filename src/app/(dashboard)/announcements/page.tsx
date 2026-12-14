import { AnnouncementsPage } from "@/components/announcements/announcements-page";
import { Topbar } from "@/components/dashboard/topbar";

export default function Page() {
  return (
    <>
      <Topbar breadcrumb="Platform Operations / Announcements" />
      <AnnouncementsPage />
    </>
  );
}
