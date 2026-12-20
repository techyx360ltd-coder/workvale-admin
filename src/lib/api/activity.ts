import { apiFetch } from "./client";
import type { ApiPlatformPermissionDef } from "./staff-roles";

export async function listPlatformPermissions() {
  return apiFetch<{
    groups: { id: string; label: string }[];
    items: ApiPlatformPermissionDef[];
  }>(
    "/platform/permissions",
    { method: "GET" },
    "Unable to load permissions.",
  );
}

export type ApiPlatformActivityItem = {
  id: string;
  action: string;
  title: string;
  detail: string | null;
  organisationId: string | null;
  organisationName: string | null;
  actorUserId: string | null;
  actorName: string | null;
  actorEmail: string | null;
  createdAt: string;
};
