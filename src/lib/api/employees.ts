import { apiFetch } from "./client";

export type ApiEmployeeStatus = "active" | "inactive" | "terminated";
export type ApiEmployeeCategory = "internal" | "outsourced" | "candidate";

export type ApiPlatformEmployee = {
  id: string;
  employeeNumber: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  category: ApiEmployeeCategory;
  status: ApiEmployeeStatus;
  jobTitle: string | null;
  hireDate: string | null;
  hasWorkvaleAccount: boolean;
  organisationId: string;
  organisationName: string | null;
  organisationCountry: string | null;
  organisationState: string | null;
  activeDeployment: {
    id: string;
    clientId: string;
    clientName: string | null;
    departmentId: string | null;
    departmentName: string | null;
    locationId: string | null;
    locationName: string | null;
    startDate: string;
  } | null;
  createdAt: string;
  updatedAt: string;
};

export type ApiPlatformEmployeeDetail = ApiPlatformEmployee & {
  documents: {
    id: string;
    name: string;
    type: string;
    uploadedAt: string;
  }[];
  deployments: {
    id: string;
    status: string;
    clientId: string;
    clientName: string | null;
    departmentName: string | null;
    locationName: string | null;
    startDate: string;
    endDate: string | null;
  }[];
};

export type ApiPlatformEmployeeStats = {
  total: number;
  active: number;
  inactive: number;
  terminated: number;
  internal: number;
  outsourced: number;
};

export async function listPlatformEmployees(params?: {
  organisationId?: string;
  status?: ApiEmployeeStatus;
  category?: ApiEmployeeCategory;
  search?: string;
  undeployed?: boolean;
}) {
  const query = new URLSearchParams();
  if (params?.organisationId) query.set("organisationId", params.organisationId);
  if (params?.status) query.set("status", params.status);
  if (params?.category) query.set("category", params.category);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  if (params?.undeployed) query.set("undeployed", "true");
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiFetch<{
    items: ApiPlatformEmployee[];
    stats: ApiPlatformEmployeeStats;
  }>(
    `/platform/employees${suffix}`,
    { method: "GET" },
    "Unable to load employees.",
  );
}
