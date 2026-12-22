import { apiFetch } from "./client";
import type { ApiPaginationMeta } from "./client";
import type { ApiUsageConsumptionPeriod, ApiUsageConsumptionResponse } from "./analytics";

export type ApiOrganisationStatus =
  | "draft"
  | "active"
  | "inactive"
  | "suspended"
  | "pending";

export type ApiOrganisationVerificationStatus =
  | "unverified"
  | "pending"
  | "verified"
  | "rejected"
  | "additional_info_required";

export type ApiOrganisationSubscriptionPlan = string;

export type ApiOrganisationSubscriptionStatus =
  | "active"
  | "trial"
  | "past_due"
  | "cancelled"
  | "pending_payment";

export type ApiOrganisation = {
  id: string;
  name: string;
  tradingName: string | null;
  slug: string;
  status: ApiOrganisationStatus;
  verificationStatus: ApiOrganisationVerificationStatus;
  verificationNotes?: string | null;
  businessCategoryId: string | null;
  businessCategory: {
    id: string;
    name: string;
    slug: string;
  } | null;
  industry: string | null;
  businessType: string | null;
  registrationNumber: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  country: string | null;
  state: string | null;
  city: string | null;
  address: string | null;
  subscriptionPlan: ApiOrganisationSubscriptionPlan | null;
  subscriptionStatus: ApiOrganisationSubscriptionStatus | null;
  billingCycle: string | null;
  subscriptionStartDate: string | null;
  trialPeriod: string | null;
  employeeAllowance: number | null;
  employeesManaged: number;
  allowCompanyAccess: boolean;
  logoUrl: string | null;
  primaryColour: string | null;
  secondaryColour: string | null;
  workspaceName: string | null;
  draftMeta?: {
    wizardStep: number | null;
    sendInvite: boolean | null;
    adminEmail: string | null;
    adminFirstName: string | null;
    adminLastName: string | null;
    adminPhone: string | null;
    adminJobTitle: string | null;
  } | null;
  createdAt: string;
  updatedAt: string;
};

export type UpdateOrganisationPayload = {
  name?: string;
  tradingName?: string | null;
  registrationNumber?: string | null;
  businessType?: string | null;
  industry?: string | null;
  businessCategoryId?: string | null;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
  country?: string | null;
  state?: string | null;
  city?: string | null;
  address?: string | null;
  status?: ApiOrganisationStatus;
  verificationStatus?: ApiOrganisationVerificationStatus;
  verificationNotes?: string | null;
  subscriptionPlan?: ApiOrganisationSubscriptionPlan | null;
  subscriptionStatus?: ApiOrganisationSubscriptionStatus | null;
  billingCycle?: string | null;
  subscriptionStartDate?: string | null;
  trialPeriod?: string | null;
  employeeAllowance?: number | null;
  allowCompanyAccess?: boolean;
  logoUrl?: string | null;
  primaryColour?: string | null;
  secondaryColour?: string | null;
  workspaceName?: string | null;
};

export type SaveOrganisationDraftPayload = Omit<
  CreateOrganisationPayload,
  "name" | "status"
> & {
  name?: string;
  wizardStep?: number;
};

export type CreateOrganisationPayload = {
  name: string;
  tradingName?: string;
  slug?: string;
  registrationNumber?: string;
  businessType?: string;
  industry?: string;
  businessCategoryId?: string;
  email?: string;
  phone?: string;
  website?: string;
  country?: string;
  state?: string;
  city?: string;
  address?: string;
  status?: ApiOrganisationStatus;
  verificationStatus?: ApiOrganisationVerificationStatus;
  subscriptionPlan?: ApiOrganisationSubscriptionPlan;
  subscriptionStatus?: ApiOrganisationSubscriptionStatus;
  billingCycle?: string;
  subscriptionStartDate?: string;
  trialPeriod?: string;
  employeeAllowance?: number;
  allowCompanyAccess?: boolean;
  logoUrl?: string;
  primaryColour?: string;
  secondaryColour?: string;
  workspaceName?: string;
  sendInvite?: boolean;
  adminEmail?: string;
  adminFirstName?: string;
  adminLastName?: string;
  adminPhone?: string;
  adminJobTitle?: string;
};

export type CreateOrganisationResponse = {
  organisation: ApiOrganisation;
  adminInvite: {
    inviteToken?: string;
    inviteUrl?: string;
    email?: string;
  } | null;
};

export async function listOrganisations(params?: {
  status?: ApiOrganisationStatus;
  verificationStatus?: ApiOrganisationVerificationStatus;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.verificationStatus) {
    query.set("verificationStatus", params.verificationStatus);
  }
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiFetch<ApiOrganisation[]>(
    `/organisations${suffix}`,
    { method: "GET" },
    "Unable to load companies.",
  );
}

export async function listOrganisationsPage(params: {
  status?: ApiOrganisationStatus;
  verificationStatus?: ApiOrganisationVerificationStatus;
  search?: string;
  page: number;
  limit: number;
}) {
  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  if (params.verificationStatus) {
    query.set("verificationStatus", params.verificationStatus);
  }
  if (params.search?.trim()) query.set("search", params.search.trim());
  query.set("page", String(params.page));
  query.set("limit", String(params.limit));

  return apiFetch<{ items: ApiOrganisation[]; meta: ApiPaginationMeta }>(
    `/organisations?${query.toString()}`,
    { method: "GET" },
    "Unable to load companies.",
  );
}

export async function getUsageConsumption(
  period: ApiUsageConsumptionPeriod = "30d",
) {
  const query = new URLSearchParams({ period });
  return apiFetch<ApiUsageConsumptionResponse>(
    `/platform/usage-consumption?${query.toString()}`,
    { method: "GET" },
    "Unable to load usage consumption.",
  );
}

export async function getOrganisation(id: string) {
  return apiFetch<ApiOrganisation>(
    `/organisations/${id}`,
    { method: "GET" },
    "Unable to load company.",
  );
}

export type ApiOrganisationEntitlement = {
  planSlug: string | null;
  subscriptionStatus: string | null;
  modules: string[];
  planModules: string[];
  companyDisabledModules: string[];
  gatedModulesLocked: boolean;
  catalog: Array<{
    id: string;
    label: string;
    description: string;
    planGated: boolean;
    enabled: boolean;
  }>;
  limits?: {
    employeeAllowance: number;
    maxApiKeys: number;
    maxWebhooks: number;
  };
  usage?: {
    seatsUsed: number;
    apiKeysUsed: number;
    webhooksUsed: number;
  };
};

export async function getOrganisationEntitlements(organisationId: string) {
  return apiFetch<ApiOrganisationEntitlement>(
    `/organisations/${organisationId}/entitlements`,
    { method: "GET" },
    "Unable to load company entitlements.",
  );
}

export async function updateOrganisation(
  id: string,
  payload: UpdateOrganisationPayload,
) {
  return apiFetch<ApiOrganisation>(
    `/organisations/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
    "Unable to update company.",
  );
}

export type ApiCompanyAdmin = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  jobTitle: string | null;
  status: string;
  lastLoginAt: string | null;
  createdAt: string;
};

export type ApiCompanyAdminResponse = { user: ApiCompanyAdmin | null };

export async function getCompanyAdmin(organisationId: string) {
  return apiFetch<ApiCompanyAdminResponse>(
    `/organisations/${organisationId}/admin`,
    { method: "GET" },
    "Unable to load the company admin.",
  );
}

export async function updateCompanyAdmin(
  organisationId: string,
  payload: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string | null;
    jobTitle?: string | null;
  },
) {
  return apiFetch<ApiCompanyAdminResponse>(
    `/organisations/${organisationId}/admin`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
    "Unable to update the company admin.",
  );
}

export async function createOrganisation(payload: CreateOrganisationPayload) {
  return apiFetch<CreateOrganisationResponse>(
    "/organisations",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to create company.",
  );
}

export async function saveOrganisationDraft(
  payload: SaveOrganisationDraftPayload,
  draftId?: string,
) {
  if (draftId) {
    return apiFetch<{ organisation: ApiOrganisation }>(
      `/organisations/drafts/${draftId}`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      },
      "Unable to save draft.",
    );
  }

  return apiFetch<{ organisation: ApiOrganisation }>(
    "/organisations/drafts",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to save draft.",
  );
}

export async function publishOrganisation(
  id: string,
  payload: CreateOrganisationPayload,
) {
  return apiFetch<CreateOrganisationResponse>(
    `/organisations/${id}/publish`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to publish company.",
  );
}

export async function suspendOrganisation(id: string) {
  return apiFetch<ApiOrganisation>(
    `/organisations/${id}/suspend`,
    { method: "POST" },
    "Unable to suspend company.",
  );
}

export async function deactivateOrganisation(id: string) {
  return apiFetch<ApiOrganisation>(
    `/organisations/${id}/deactivate`,
    { method: "POST" },
    "Unable to deactivate company.",
  );
}

export async function activateOrganisation(id: string) {
  return apiFetch<ApiOrganisation>(
    `/organisations/${id}/activate`,
    { method: "POST" },
    "Unable to activate company.",
  );
}

export async function deleteOrganisation(id: string) {
  return apiFetch<{ id: string; deleted: true }>(
    `/organisations/${id}`,
    { method: "DELETE" },
    "Unable to delete company.",
  );
}

export type ApiOrganisationActivityItem = {
  id: string;
  action: string;
  actorName?: string | null;
  actorEmail?: string | null;
  entityType?: string | null;
  entityId?: string | null;
  createdAt: string;
  metadata?: Record<string, unknown> | null;
};

export async function listOrganisationActivity(
  id: string,
  limit = 25,
): Promise<{ items: ApiOrganisationActivityItem[] }> {
  return apiFetch<{ items: ApiOrganisationActivityItem[] }>(
    `/organisations/${id}/activity?limit=${limit}`,
    { method: "GET" },
    "Unable to load company activity.",
  );
}

export type ApiOrganisationBillingHistoryItem = {
  id: string;
  invoiceNumber?: string | null;
  amount: number;
  currency: string;
  status: string;
  issuedAt?: string | null;
  dueDate?: string | null;
  paidAt?: string | null;
};
