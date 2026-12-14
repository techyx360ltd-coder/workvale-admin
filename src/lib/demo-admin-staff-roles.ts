export type PlatformRoleKind = "System" | "Custom";
export type PlatformRoleStatus = "Active" | "Inactive";
export type PlatformStaffStatus = "Active" | "Invited" | "Suspended";

export type AdminStaffRolesTab = "staff" | "roles";

export type PlatformPermissionGroupId =
  | "companies"
  | "billing"
  | "operations"
  | "reports"
  | "administration";

export type PlatformPermissionDef = {
  id: string;
  label: string;
  description: string;
  group: PlatformPermissionGroupId;
};

export type PlatformRoleRecord = {
  id: string;
  code?: string;
  name: string;
  description: string;
  kind: PlatformRoleKind;
  status: PlatformRoleStatus;
  memberCount: number;
  permissionIds: string[];
  updatedAt: string;
};

export type PlatformStaffRecord = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  roleId: string;
  roleName: string;
  status: PlatformStaffStatus;
  lastActive: string;
  invitedAt: string;
  initials: string;
  accent: string;
  pendingInviteId?: string | null;
};

export const adminStaffRolesTabs: {
  id: AdminStaffRolesTab;
  label: string;
}[] = [
  { id: "staff", label: "Admin staff" },
  { id: "roles", label: "Roles" },
];

export const platformPermissionGroups: {
  id: PlatformPermissionGroupId;
  label: string;
}[] = [
  { id: "companies", label: "Business management" },
  { id: "billing", label: "Subscription & revenue" },
  { id: "operations", label: "Platform operations" },
  { id: "reports", label: "Reports & analytics" },
  { id: "administration", label: "Administration" },
];

export const platformPermissionCatalog: PlatformPermissionDef[] = [
  {
    id: "organisations.read",
    label: "View companies",
    description: "Browse organisations and company profiles",
    group: "companies",
  },
  {
    id: "organisations.create",
    label: "Create companies",
    description: "Register and publish new organisations",
    group: "companies",
  },
  {
    id: "organisations.update",
    label: "Manage companies",
    description: "Edit, suspend, activate, or verify companies",
    group: "companies",
  },
  {
    id: "employees.read",
    label: "View employees",
    description: "Browse workforce records across tenants",
    group: "companies",
  },
  {
    id: "business_categories.manage",
    label: "Manage categories",
    description: "Create and update business categories",
    group: "companies",
  },
  {
    id: "subscription_plans.manage",
    label: "Manage plans",
    description: "Edit subscription plan catalog and pricing",
    group: "billing",
  },
  {
    id: "platform_invoices.manage",
    label: "Manage invoices",
    description: "Issue, void, and follow up platform invoices",
    group: "billing",
  },
  {
    id: "platform_payments.manage",
    label: "Manage payments",
    description: "Record, refund, and retry platform payments",
    group: "billing",
  },
  {
    id: "platform_analytics.read",
    label: "View revenue analytics",
    description: "Access MRR, collection, and revenue charts",
    group: "billing",
  },
  {
    id: "platform_activity.read",
    label: "View platform activity",
    description: "Read cross-tenant audit activity",
    group: "operations",
  },
  {
    id: "announcements.manage",
    label: "Manage announcements",
    description: "Draft, schedule, and publish notices",
    group: "operations",
  },
  {
    id: "support.manage",
    label: "Handle support",
    description: "Review support and complaint queues",
    group: "operations",
  },
  {
    id: "reports.read",
    label: "View reports",
    description: "Open business, financial, and platform reports",
    group: "reports",
  },
  {
    id: "users.invite",
    label: "Invite admin staff",
    description: "Send invites for platform operator accounts",
    group: "administration",
  },
  {
    id: "users.manage",
    label: "Manage admin staff",
    description: "Change roles and suspend platform users",
    group: "administration",
  },
  {
    id: "roles.manage",
    label: "Manage roles",
    description: "Create custom roles and assign permissions",
    group: "administration",
  },
  {
    id: "audit.read",
    label: "View audit logs",
    description: "Inspect detailed security and audit trails",
    group: "administration",
  },
  {
    id: "settings.update",
    label: "Update platform settings",
    description: "Change platform configuration and security controls",
    group: "administration",
  },
];

const allPermissionIds = platformPermissionCatalog.map((item) => item.id);

const operatorPermissions = [
  "organisations.read",
  "organisations.create",
  "organisations.update",
  "employees.read",
  "business_categories.manage",
  "platform_activity.read",
  "announcements.manage",
  "support.manage",
  "reports.read",
];

const billingPermissions = [
  "organisations.read",
  "subscription_plans.manage",
  "platform_invoices.manage",
  "platform_payments.manage",
  "platform_analytics.read",
  "reports.read",
];

const supportPermissions = [
  "organisations.read",
  "employees.read",
  "platform_activity.read",
  "announcements.manage",
  "support.manage",
];

const auditorPermissions = [
  "organisations.read",
  "platform_activity.read",
  "platform_analytics.read",
  "reports.read",
  "audit.read",
];

export const demoPlatformRoles: PlatformRoleRecord[] = [
  {
    id: "role_super_admin",
    name: "Super Admin",
    description: "Full platform control across tenants, billing, and security.",
    kind: "System",
    status: "Active",
    memberCount: 2,
    permissionIds: allPermissionIds,
    updatedAt: "01 Mar 2026",
  },
  {
    id: "role_platform_operator",
    name: "Platform Operator",
    description:
      "Day-to-day company onboarding, verification, and operations support.",
    kind: "System",
    status: "Active",
    memberCount: 3,
    permissionIds: operatorPermissions,
    updatedAt: "12 Dec 2026",
  },
  {
    id: "role_billing_admin",
    name: "Billing Admin",
    description: "Owns plans, invoices, payments, and revenue analytics.",
    kind: "System",
    status: "Active",
    memberCount: 1,
    permissionIds: billingPermissions,
    updatedAt: "08 Dec 2026",
  },
  {
    id: "role_support_agent",
    name: "Support Agent",
    description: "Handles company support queues and broadcast announcements.",
    kind: "Custom",
    status: "Active",
    memberCount: 2,
    permissionIds: supportPermissions,
    updatedAt: "10 Dec 2026",
  },
  {
    id: "role_security_auditor",
    name: "Security Auditor",
    description: "Read-only access for compliance reviews and audit trails.",
    kind: "Custom",
    status: "Active",
    memberCount: 1,
    permissionIds: auditorPermissions,
    updatedAt: "05 Dec 2026",
  },
  {
    id: "role_integrations_viewer",
    name: "Integrations Viewer",
    description: "Legacy role retained for historical access reviews.",
    kind: "Custom",
    status: "Inactive",
    memberCount: 0,
    permissionIds: ["organisations.read", "reports.read"],
    updatedAt: "18 Nov 2026",
  },
];

export const demoPlatformStaff: PlatformStaffRecord[] = [
  {
    id: "staff_01",
    firstName: "Ada",
    lastName: "Okoro",
    email: "ada.okoro@workvale.local",
    roleId: "role_super_admin",
    roleName: "Super Admin",
    status: "Active",
    lastActive: "13 Dec 2026, 15:40",
    invitedAt: "02 Jan 2026",
    initials: "AO",
    accent: "#051c3d",
  },
  {
    id: "staff_02",
    firstName: "Tunde",
    lastName: "Balogun",
    email: "tunde.balogun@workvale.local",
    roleId: "role_super_admin",
    roleName: "Super Admin",
    status: "Active",
    lastActive: "13 Dec 2026, 11:05",
    invitedAt: "04 Jan 2026",
    initials: "TB",
    accent: "#08bb1e",
  },
  {
    id: "staff_03",
    firstName: "Chinonso",
    lastName: "Eze",
    email: "chinonso.eze@workvale.local",
    roleId: "role_platform_operator",
    roleName: "Platform Operator",
    status: "Active",
    lastActive: "12 Dec 2026, 18:22",
    invitedAt: "15 Feb 2026",
    initials: "CE",
    accent: "#2f8fdb",
  },
  {
    id: "staff_04",
    firstName: "Fatima",
    lastName: "Bello",
    email: "fatima.bello@workvale.local",
    roleId: "role_platform_operator",
    roleName: "Platform Operator",
    status: "Invited",
    lastActive: "—",
    invitedAt: "11 Dec 2026",
    initials: "FB",
    accent: "#1f9e8f",
  },
  {
    id: "staff_05",
    firstName: "Ibrahim",
    lastName: "Sule",
    email: "ibrahim.sule@workvale.local",
    roleId: "role_billing_admin",
    roleName: "Billing Admin",
    status: "Active",
    lastActive: "13 Dec 2026, 09:18",
    invitedAt: "20 Mar 2026",
    initials: "IS",
    accent: "#d4921a",
  },
  {
    id: "staff_06",
    firstName: "Ngozi",
    lastName: "Amadi",
    email: "ngozi.amadi@workvale.local",
    roleId: "role_support_agent",
    roleName: "Support Agent",
    status: "Active",
    lastActive: "12 Dec 2026, 16:44",
    invitedAt: "08 Apr 2026",
    initials: "NA",
    accent: "#7c3aed",
  },
  {
    id: "staff_07",
    firstName: "Kelvin",
    lastName: "Ojo",
    email: "kelvin.ojo@workvale.local",
    roleId: "role_support_agent",
    roleName: "Support Agent",
    status: "Suspended",
    lastActive: "01 Dec 2026, 12:10",
    invitedAt: "22 May 2026",
    initials: "KO",
    accent: "#c94b6a",
  },
  {
    id: "staff_08",
    firstName: "Zainab",
    lastName: "Musa",
    email: "zainab.musa@workvale.local",
    roleId: "role_security_auditor",
    roleName: "Security Auditor",
    status: "Invited",
    lastActive: "—",
    invitedAt: "12 Dec 2026",
    initials: "ZM",
    accent: "#1769ad",
  },
  {
    id: "staff_09",
    firstName: "David",
    lastName: "Ike",
    email: "david.ike@workvale.local",
    roleId: "role_platform_operator",
    roleName: "Platform Operator",
    status: "Active",
    lastActive: "11 Dec 2026, 14:02",
    invitedAt: "03 Jun 2026",
    initials: "DI",
    accent: "#079e1a",
  },
];

export function getAdminStaffStats(staff: PlatformStaffRecord[]) {
  return {
    total: staff.length,
    active: staff.filter((item) => item.status === "Active").length,
    invited: staff.filter((item) => item.status === "Invited").length,
    suspended: staff.filter((item) => item.status === "Suspended").length,
  };
}

export function getPlatformRoleStats(roles: PlatformRoleRecord[]) {
  return {
    total: roles.length,
    system: roles.filter((item) => item.kind === "System").length,
    custom: roles.filter((item) => item.kind === "Custom").length,
    active: roles.filter((item) => item.status === "Active").length,
  };
}

export function createPlatformStaffId() {
  return `staff_${Math.random().toString(36).slice(2, 9)}`;
}

export function createPlatformRoleId() {
  return `role_${Math.random().toString(36).slice(2, 9)}`;
}

export function staffDisplayName(staff: PlatformStaffRecord) {
  return `${staff.firstName} ${staff.lastName}`.trim();
}

export function initialsFromName(firstName: string, lastName: string) {
  const first = firstName.trim().charAt(0);
  const last = lastName.trim().charAt(0);
  return `${first}${last}`.toUpperCase() || "WV";
}
