import type { ApiPlatformEmployee, ApiPlatformEmployeeDetail } from "@/lib/api";

export type EmploymentType = "Internal Employee" | "Outsourced Employee";
export type EmploymentStatus = "Active" | "Inactive" | "Terminated";
export type PlatformAccess = "Enabled" | "Restricted";

export type EmployeeRecord = {
  id: string;
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  initials: string;
  accent: string;
  companyId: string;
  companyName: string;
  employmentType: EmploymentType;
  jobTitle: string;
  clientCompany: string | null;
  department: string;
  workLocation: string;
  country: string;
  state: string;
  dateAdded: string;
  dateAddedIso: string;
  employmentStatus: EmploymentStatus;
  platformAccess: PlatformAccess;
  startDate: string;
  hasWorkvaleAccount: boolean;
  lastLogin: string | null;
  documents?: { id: string; name: string; type: string; uploadedAt: string }[];
  deployments?: {
    id: string;
    status: string;
    clientName: string | null;
    departmentName: string | null;
    locationName: string | null;
    startDate: string;
    endDate: string | null;
  }[];
};

export type EmployeeQuickTab = "all" | "active" | "inactive" | "terminated";

export const employeeQuickTabs: { id: EmployeeQuickTab; label: string }[] = [
  { id: "all", label: "All Employees" },
  { id: "active", label: "Active" },
  { id: "inactive", label: "Inactive" },
  { id: "terminated", label: "Terminated" },
];

export const employmentTypeOptions: EmploymentType[] = [
  "Internal Employee",
  "Outsourced Employee",
];

export const employmentStatusOptions: EmploymentStatus[] = [
  "Active",
  "Inactive",
  "Terminated",
];

const ACCENTS = ["#051C3D", "#08BB1E", "#2857FF", "#B45309", "#7C3AED"];

const STATUS_FROM_API: Record<string, EmploymentStatus> = {
  active: "Active",
  inactive: "Inactive",
  terminated: "Terminated",
};

const STATUS_TO_API: Record<EmploymentStatus, string> = {
  Active: "active",
  Inactive: "inactive",
  Terminated: "terminated",
};

const CATEGORY_FROM_API: Record<string, EmploymentType> = {
  internal: "Internal Employee",
  outsourced: "Outsourced Employee",
  candidate: "Internal Employee",
};

const CATEGORY_TO_API: Record<EmploymentType, "internal" | "outsourced"> = {
  "Internal Employee": "internal",
  "Outsourced Employee": "outsourced",
};

export function toApiEmployeeStatus(status: EmploymentStatus) {
  return STATUS_TO_API[status] as "active" | "inactive" | "terminated";
}

export function toApiEmployeeCategory(type: EmploymentType) {
  return CATEGORY_TO_API[type];
}

function formatDate(value: string | Date | null | undefined) {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) {
    const asDay = typeof value === "string" ? new Date(`${value}T00:00:00`) : null;
    if (!asDay || Number.isNaN(asDay.getTime())) return String(value);
    return asDay.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function isoDay(value: string | Date | null | undefined) {
  if (!value) return "";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    return value.slice(0, 10);
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

function initialsOf(firstName: string, lastName: string) {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || "EM";
}

function accentFor(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) hash = (hash + id.charCodeAt(i)) % ACCENTS.length;
  return ACCENTS[hash] ?? ACCENTS[0];
}

export function mapApiPlatformEmployee(
  item: ApiPlatformEmployee | ApiPlatformEmployeeDetail,
): EmployeeRecord {
  const detail = item as ApiPlatformEmployeeDetail;
  return {
    id: item.id,
    employeeId: item.employeeNumber,
    firstName: item.firstName,
    lastName: item.lastName,
    email: item.email ?? "—",
    phone: item.phone ?? "—",
    initials: initialsOf(item.firstName, item.lastName),
    accent: accentFor(item.id),
    companyId: item.organisationId,
    companyName: item.organisationName ?? "—",
    employmentType: CATEGORY_FROM_API[item.category] ?? "Outsourced Employee",
    jobTitle: item.jobTitle ?? "—",
    clientCompany: item.activeDeployment?.clientName ?? null,
    department: item.activeDeployment?.departmentName ?? "—",
    workLocation: item.activeDeployment?.locationName ?? "—",
    country: item.organisationCountry ?? "—",
    state: item.organisationState ?? "—",
    dateAdded: formatDate(item.createdAt),
    dateAddedIso: isoDay(item.createdAt),
    employmentStatus: STATUS_FROM_API[item.status] ?? "Inactive",
    platformAccess: item.hasWorkvaleAccount ? "Enabled" : "Restricted",
    startDate: formatDate(item.hireDate),
    hasWorkvaleAccount: item.hasWorkvaleAccount,
    lastLogin: null,
    documents: detail.documents,
    deployments: detail.deployments,
  };
}

export function fullName(employee: Pick<EmployeeRecord, "firstName" | "lastName">) {
  return `${employee.firstName} ${employee.lastName}`.trim();
}

/** @deprecated Demo seed retained for reference only. */
export const demoEmployees: EmployeeRecord[] = [];

export function getEmployeeById(_id: string): EmployeeRecord | null {
  return null;
}
