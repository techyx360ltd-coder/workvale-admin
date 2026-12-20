import { apiFetch } from "./client";
import type { ApiOrganisationSubscriptionStatus } from "./organisations";
import type { ApiSubscriptionPlanAccent } from "./subscription-plans";

export type ApiCompanySubscription = {
  id: string;
  organisationId: string;
  name: string;
  email: string | null;
  slug: string;
  initials: string;
  primaryColour: string | null;
  secondaryColour: string | null;
  subscriptionPlan: string | null;
  planName: string | null;
  planAccent: ApiSubscriptionPlanAccent | null;
  planId: string | null;
  subscriptionStatus: ApiOrganisationSubscriptionStatus | null;
  billingCycle: string | null;
  billingCycleNormalized: "Monthly" | "Annually" | null;
  subscriptionStartDate: string | null;
  subscriptionRenewsAt: string | null;
  subscriptionLastPaymentAt: string | null;
  subscriptionAutoRenew: boolean;
  trialPeriod: string | null;
  employeeAllowance: number | null;
  seatsUsed: number;
  amount: number | null;
  currency: string;
  createdAt: string;
  updatedAt: string;
};

export type ApiCompanySubscriptionStats = {
  total: number;
  active: number;
  trial: number;
  pastDue: number;
  cancelled: number;
  pendingPayment: number;
  estimatedMrr: number;
};

export type ListCompanySubscriptionsResponse = {
  items: ApiCompanySubscription[];
  stats: ApiCompanySubscriptionStats;
};

export type UpdateCompanySubscriptionPayload = {
  subscriptionPlan?: string;
  subscriptionStatus?: ApiOrganisationSubscriptionStatus;
  billingCycle?: string;
  subscriptionStartDate?: string | null;
  subscriptionRenewsAt?: string | null;
  trialPeriod?: string | null;
  employeeAllowance?: number | null;
  subscriptionAutoRenew?: boolean;
};

export async function listCompanySubscriptions(params?: {
  search?: string;
  plan?: string;
  status?: ApiOrganisationSubscriptionStatus;
  billingCycle?: string;
}) {
  const query = new URLSearchParams();
  if (params?.search?.trim()) query.set("search", params.search.trim());
  if (params?.plan) query.set("plan", params.plan);
  if (params?.status) query.set("status", params.status);
  if (params?.billingCycle) query.set("billingCycle", params.billingCycle);
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiFetch<ListCompanySubscriptionsResponse>(
    `/organisations/subscriptions${suffix}`,
    { method: "GET" },
    "Unable to load company subscriptions.",
  );
}

export async function updateCompanySubscription(
  organisationId: string,
  payload: UpdateCompanySubscriptionPayload,
) {
  return apiFetch<ApiCompanySubscription>(
    `/organisations/${organisationId}/subscription`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
    "Unable to update subscription.",
  );
}

export async function cancelCompanySubscription(organisationId: string) {
  return apiFetch<ApiCompanySubscription>(
    `/organisations/${organisationId}/subscription/cancel`,
    { method: "POST" },
    "Unable to cancel subscription.",
  );
}

export async function reactivateCompanySubscription(organisationId: string) {
  return apiFetch<ApiCompanySubscription>(
    `/organisations/${organisationId}/subscription/reactivate`,
    { method: "POST" },
    "Unable to reactivate subscription.",
  );
}

export async function markCompanySubscriptionPaid(organisationId: string) {
  return apiFetch<ApiCompanySubscription>(
    `/organisations/${organisationId}/subscription/mark-paid`,
    { method: "POST" },
    "Unable to mark subscription as paid.",
  );
}
