import type { ApiPlatformRole, ApiPlatformStaff } from "@/lib/api";
import type {
  PlatformRoleRecord,
  PlatformStaffRecord,
} from "@/lib/demo-admin-staff-roles";
import { initialsFromName } from "@/lib/demo-admin-staff-roles";

const ACCENTS = [
  "#051c3d",
  "#08bb1e",
  "#2f8fdb",
  "#1f9e8f",
  "#d4921a",
  "#7c3aed",
  "#c94b6a",
  "#1769ad",
];

function accentForId(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash + id.charCodeAt(i) * (i + 1)) % ACCENTS.length;
  }
  return ACCENTS[hash] ?? ACCENTS[0];
}

function formatStamp(value: string) {
  if (!value || value === "—") return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function mapPlatformRole(row: ApiPlatformRole): PlatformRoleRecord {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    description: row.description,
    kind: row.kind === "system" ? "System" : "Custom",
    status: row.status === "active" ? "Active" : "Inactive",
    memberCount: row.memberCount,
    permissionIds: row.permissionIds,
    updatedAt: formatStamp(row.updatedAt),
  };
}

export function mapPlatformStaff(row: ApiPlatformStaff): PlatformStaffRecord {
  return {
    id: row.id,
    firstName: row.firstName,
    lastName: row.lastName,
    email: row.email,
    roleId: row.roleId,
    roleName: row.roleName,
    status:
      row.status === "invited"
        ? "Invited"
        : row.status === "suspended"
          ? "Suspended"
          : "Active",
    lastActive: formatStamp(row.lastActive),
    invitedAt: formatStamp(row.invitedAt),
    initials: initialsFromName(row.firstName, row.lastName),
    accent: accentForId(row.id),
    pendingInviteId: row.pendingInviteId,
  };
}
