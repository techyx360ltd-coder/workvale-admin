import { apiFetch } from "./client";
import type { ApiOrganisationSubscriptionStatus } from "./organisations";
import type { ApiPlatformPayment } from "./payments";
import type { ApiSubscriptionPlanAccent } from "./subscription-plans";

export async function refundPlatformPayment(id: string) {
  return apiFetch<ApiPlatformPayment>(
    `/platform/payments/${id}/refund`,
    { method: "POST" },
    "Unable to refund payment.",
  );
}

export async function retryPlatformPayment(id: string) {
  return apiFetch<ApiPlatformPayment>(
    `/platform/payments/${id}/retry`,
    { method: "POST" },
    "Unable to retry payment.",
  );
}

export type ApiRevenueAnalyticsPeriod = "7d" | "30d" | "90d" | "12m";

export type ApiRevenueAnalyticsResponse = {
  period: ApiRevenueAnalyticsPeriod;
  currency: string;
  generatedAt: string;
  kpis: {
    mrr: number;
    arr: number;
    periodRevenue: number;
    periodRefunds: number;
    periodNet: number;
    arpu: number;
    churnRate: number;
    activeSubscriptions: number;
    growthLabel: string;
  };
  trend: Array<{
    label: string;
    revenue: number;
    refunds: number;
    net: number;
  }>;
  planMix: Array<{
    name: string;
    value: number;
    subscribers: number;
    color: string;
  }>;
  collectionMix: Array<{
    name: string;
    value: number;
    color: string;
  }>;
  topCompanies: Array<{
    id: string;
    name: string;
    initials: string;
    accent: string;
    plan: string;
    planSlug: string | null;
    planAccent: ApiSubscriptionPlanAccent | null;
    mrr: number;
    paidVolume: number;
    status: ApiOrganisationSubscriptionStatus | null;
  }>;
};

export async function getRevenueAnalytics(
  period: ApiRevenueAnalyticsPeriod = "30d",
) {
  const query = new URLSearchParams({ period });
  return apiFetch<ApiRevenueAnalyticsResponse>(
    `/platform/revenue-analytics?${query.toString()}`,
    { method: "GET" },
    "Unable to load revenue analytics.",
  );
}

export type ApiUsageConsumptionPeriod = "7d" | "30d" | "90d";

export type ApiUsageHealth = "Healthy" | "Near limit" | "Over limit";

export type ApiUsageConsumptionResponse = {
  period: ApiUsageConsumptionPeriod;
  generatedAt: string;
  kpis: {
    companies: number;
    seatsUsed: number;
    seatsAllowance: number;
    apiCalls: number;
    nearLimit: number;
    overLimit: number;
  };
  trend: Array<{
    label: string;
    seats: number;
    apiCalls: number;
  }>;
  companies: Array<{
    id: string;
    companyId: string;
    companyName: string;
    initials: string;
    accent: string;
    plan: string;
    planSlug: string | null;
    seatsUsed: number;
    seatsAllowance: number;
    storageUsedMb: number;
    storageAllowanceMb: number;
    apiCalls: number;
    apiAllowance: number;
    aiCreditsUsed: number;
    aiCreditsAllowance: number;
    health: ApiUsageHealth;
  }>;
};
