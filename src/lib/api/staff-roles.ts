import { apiFetch } from "./client";
import type { LoginSuccess } from "./auth";

export async function acceptInviteRequest(payload: {
  token: string;
  password: string;
  firstName?: string;
  lastName?: string;
}) {
  return apiFetch<LoginSuccess>(
    "/auth/invites/accept",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to set password.",
  );
}

export type ApiPlatformRole = {
  id: string;
  code: string;
  name: string;
  description: string;
  kind: "system" | "custom";
  status: "active" | "inactive";
  memberCount: number;
  permissionIds: string[];
  updatedAt: string;
};

export type ApiPlatformStaff = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  roleId: string;
  roleCode: string;
  roleName: string;
  status: "active" | "invited" | "suspended";
  lastActive: string;
  invitedAt: string;
  pendingInviteId: string | null;
};

export type ApiPlatformPermissionDef = {
  id: string;
  label: string;
  description: string;
  group: string;
};

export async function listPlatformStaff() {
  return apiFetch<{ items: ApiPlatformStaff[] }>(
    "/platform/staff",
    { method: "GET" },
    "Unable to load admin staff.",
  );
}

export async function updatePlatformStaff(
  id: string,
  payload: { status?: "active" | "disabled"; roleCode?: string },
) {
  return apiFetch<ApiPlatformStaff>(
    `/platform/staff/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update staff.",
  );
}

export async function removePlatformStaff(id: string) {
  return apiFetch<{ id: string; deleted: true }>(
    `/platform/staff/${id}`,
    { method: "DELETE" },
    "Unable to remove staff.",
  );
}

export async function listPlatformRoles() {
  return apiFetch<{ items: ApiPlatformRole[] }>(
    "/platform/roles",
    { method: "GET" },
    "Unable to load roles.",
  );
}

export async function createPlatformRole(payload: {
  name: string;
  description?: string;
  status?: "active" | "inactive";
  permissionCodes: string[];
}) {
  return apiFetch<ApiPlatformRole>(
    "/platform/roles",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to create role.",
  );
}

export async function updatePlatformRole(
  id: string,
  payload: {
    name?: string;
    description?: string;
    status?: "active" | "inactive";
    permissionCodes?: string[];
  },
) {
  return apiFetch<ApiPlatformRole>(
    `/platform/roles/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update role.",
  );
}

export async function deletePlatformRole(id: string) {
  return apiFetch<{ id: string; deleted: true }>(
    `/platform/roles/${id}`,
    { method: "DELETE" },
    "Unable to delete role.",
  );
}
