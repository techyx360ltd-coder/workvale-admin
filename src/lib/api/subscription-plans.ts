import { apiFetch } from "./client";

export type ApiSubscriptionPlanStatus = "active" | "inactive";

export type ApiSubscriptionPlanAccent =
  | "sky"
  | "green"
  | "teal"
  | "navy"
  | "amber"
  | "rose";

export type ApiSubscriptionPlan = {
  id: string;
  name: string;
  slug: string;
  tagline: string | null;
  description: string | null;
  monthlyPrice: number;
  annualPrice: number;
  currency: string;
  employeeAllowance: number;
  trialDays: number;
  features: string[];
  modules: string[];
  maxApiKeys?: number;
  maxWebhooks?: number;
  limits?: {
    maxApiKeys: number;
    maxWebhooks: number;
  };
  status: ApiSubscriptionPlanStatus;
  isPopular: boolean;
  accent: ApiSubscriptionPlanAccent;
  sortOrder: number;
  companiesCount: number;
  createdAt: string;
  updatedAt: string;
};

export type ApiPlanModuleOption = {
  id: string;
  label: string;
  description: string;
};

export type ApiSubscriptionModuleCatalog = {
  alwaysOn: ApiPlanModuleOption[];
  planGated: ApiPlanModuleOption[];
};

export type CreateSubscriptionPlanPayload = {
  name: string;
  slug?: string;
  tagline?: string;
  description?: string;
  monthlyPrice?: number;
  annualPrice?: number;
  employeeAllowance?: number;
  trialDays?: number;
  features?: string[];
  modules?: string[];
  maxApiKeys?: number;
  maxWebhooks?: number;
  status?: ApiSubscriptionPlanStatus;
  isPopular?: boolean;
  accent?: ApiSubscriptionPlanAccent;
  sortOrder?: number;
};

export type UpdateSubscriptionPlanPayload = Partial<CreateSubscriptionPlanPayload>;

export async function listSubscriptionPlans(params?: {
  status?: ApiSubscriptionPlanStatus;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiFetch<ApiSubscriptionPlan[]>(
    `/subscription-plans${suffix}`,
    { method: "GET" },
    "Unable to load subscription plans.",
  );
}

export async function getSubscriptionModuleCatalog() {
  return apiFetch<ApiSubscriptionModuleCatalog>(
    "/subscription-plans/module-catalog",
    { method: "GET" },
    "Unable to load module catalog.",
  );
}

export async function createSubscriptionPlan(
  payload: CreateSubscriptionPlanPayload,
) {
  return apiFetch<ApiSubscriptionPlan>(
    "/subscription-plans",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to create subscription plan.",
  );
}

export async function updateSubscriptionPlan(
  id: string,
  payload: UpdateSubscriptionPlanPayload,
) {
  return apiFetch<ApiSubscriptionPlan>(
    `/subscription-plans/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
    "Unable to update subscription plan.",
  );
}

export async function activateSubscriptionPlan(id: string) {
  return apiFetch<ApiSubscriptionPlan>(
    `/subscription-plans/${id}/activate`,
    { method: "POST" },
    "Unable to activate subscription plan.",
  );
}

export async function deactivateSubscriptionPlan(id: string) {
  return apiFetch<ApiSubscriptionPlan>(
    `/subscription-plans/${id}/deactivate`,
    { method: "POST" },
    "Unable to deactivate subscription plan.",
  );
}

export async function deleteSubscriptionPlan(id: string) {
  return apiFetch<{ id: string; deleted: true }>(
    `/subscription-plans/${id}`,
    { method: "DELETE" },
    "Unable to delete subscription plan.",
  );
}
