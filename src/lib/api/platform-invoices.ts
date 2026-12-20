import { apiFetch, extractErrorMessage, sessionFetch } from "./client";
import type { ApiErrorBody, ApiPaginationMeta } from "./client";
import type { ApiSubscriptionPlanAccent } from "./subscription-plans";

export type ApiPlatformInvoiceStatus =
  | "draft"
  | "open"
  | "overdue"
  | "paid"
  | "void";

export type ApiPlatformInvoice = {
  id: string;
  invoiceNumber: string;
  organisationId: string;
  organisationName: string | null;
  organisationEmail: string | null;
  organisationSlug: string | null;
  organisationInitials: string | null;
  primaryColour: string | null;
  secondaryColour: string | null;
  subscriptionPlan: string | null;
  planName: string | null;
  planAccent: ApiSubscriptionPlanAccent | null;
  billingCycle: string | null;
  billingCycleNormalized: "Monthly" | "Annually" | null;
  amount: number;
  currency: string;
  status: ApiPlatformInvoiceStatus;
  issuedAt: string;
  dueAt: string;
  paidAt: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  periodLabel: string | null;
  notes: string | null;
  reminderSentAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ApiPlatformInvoiceStats = {
  total: number;
  paidCount: number;
  paidTotal: number;
  openCount: number;
  overdueCount: number;
  outstanding: number;
  draftCount: number;
  voidCount: number;
};

export type ListPlatformInvoicesResponse = {
  items: ApiPlatformInvoice[];
  stats: ApiPlatformInvoiceStats;
};

export type CreatePlatformInvoicePayload = {
  organisationId: string;
  subscriptionPlan?: string;
  billingCycle?: string;
  amount?: number;
  status?: ApiPlatformInvoiceStatus;
  issuedAt?: string;
  dueAt?: string;
  periodStart?: string;
  periodEnd?: string;
  periodLabel?: string;
  notes?: string;
};

export async function listPlatformInvoices(params?: {
  status?: ApiPlatformInvoiceStatus;
  plan?: string;
  organisationId?: string;
  search?: string;
  page?: number;
  limit?: number;
}) {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.plan) query.set("plan", params.plan);
  if (params?.organisationId) query.set("organisationId", params.organisationId);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  if (params?.page) query.set("page", String(params.page));
  if (params?.limit) query.set("limit", String(params.limit));
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiFetch<ListPlatformInvoicesResponse & { meta?: ApiPaginationMeta }>(
    `/platform/invoices${suffix}`,
    { method: "GET" },
    "Unable to load platform invoices.",
  );
}

export async function createPlatformInvoice(
  payload: CreatePlatformInvoicePayload,
) {
  return apiFetch<ApiPlatformInvoice>(
    "/platform/invoices",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to create invoice.",
  );
}

export async function issuePlatformInvoice(id: string) {
  return apiFetch<ApiPlatformInvoice>(
    `/platform/invoices/${id}/issue`,
    { method: "POST" },
    "Unable to issue invoice.",
  );
}

export async function markPlatformInvoicePaid(id: string) {
  return apiFetch<ApiPlatformInvoice>(
    `/platform/invoices/${id}/mark-paid`,
    { method: "POST" },
    "Unable to mark invoice as paid.",
  );
}

export async function voidPlatformInvoice(id: string) {
  return apiFetch<ApiPlatformInvoice>(
    `/platform/invoices/${id}/void`,
    { method: "POST" },
    "Unable to void invoice.",
  );
}

export async function remindPlatformInvoice(id: string) {
  return apiFetch<
    ApiPlatformInvoice & { reminderSent?: boolean; reminderEmail?: string }
  >(
    `/platform/invoices/${id}/remind`,
    { method: "POST" },
    "Unable to send invoice reminder.",
  );
}

export async function getPlatformSettings() {
  return apiFetch<Record<string, unknown>>(
    "/platform/settings",
    { method: "GET" },
    "Unable to load platform settings.",
  );
}

export async function updatePlatformSettings(
  payload: Record<string, unknown>,
) {
  return apiFetch<Record<string, unknown>>(
    "/platform/settings",
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to save platform settings.",
  );
}

export async function downloadPlatformInvoicePdf(id: string, fileName?: string) {
  const response = await sessionFetch(`/platform/invoices/${id}/pdf`, {
    method: "GET",
  });

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new Error(
      extractErrorMessage(data, "Unable to download invoice PDF."),
    );
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName || `Invoice-${id}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
