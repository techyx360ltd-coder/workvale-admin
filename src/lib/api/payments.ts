import { apiFetch } from "./client";

export async function deletePlatformInvoice(id: string) {
  return apiFetch<{ id: string; deleted: true }>(
    `/platform/invoices/${id}`,
    { method: "DELETE" },
    "Unable to delete invoice.",
  );
}

export type ApiPlatformPaymentStatus =
  | "successful"
  | "pending"
  | "failed"
  | "refunded";

export type ApiPlatformPaymentMethod =
  | "card"
  | "bank_transfer"
  | "paystack"
  | "flutterwave"
  | "bachs";

export type ApiPlatformPayment = {
  id: string;
  reference: string;
  organisationId: string;
  organisationName: string | null;
  organisationEmail: string | null;
  organisationSlug: string | null;
  organisationInitials: string | null;
  primaryColour: string | null;
  secondaryColour: string | null;
  invoiceId: string | null;
  invoiceNumber: string | null;
  amount: number;
  currency: string;
  status: ApiPlatformPaymentStatus;
  method: ApiPlatformPaymentMethod;
  methodLabel: string;
  channel: string;
  processedAt: string;
  failureReason: string | null;
  refundedAt: string | null;
  providerReference: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
};

export type ApiPlatformPaymentStats = {
  total: number;
  successfulCount: number;
  successfulVolume: number;
  pendingCount: number;
  failedCount: number;
  refundedCount: number;
  refundedVolume: number;
};

export type ListPlatformPaymentsResponse = {
  items: ApiPlatformPayment[];
  stats: ApiPlatformPaymentStats;
};

export type CreatePlatformPaymentPayload = {
  organisationId: string;
  invoiceId?: string;
  amount?: number;
  method?: ApiPlatformPaymentMethod;
  channel?: string;
  status?: ApiPlatformPaymentStatus;
  failureReason?: string;
  providerReference?: string;
  reference?: string;
};

export async function listPlatformPayments(params?: {
  status?: ApiPlatformPaymentStatus;
  method?: ApiPlatformPaymentMethod;
  organisationId?: string;
  invoiceId?: string;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.method) query.set("method", params.method);
  if (params?.organisationId) query.set("organisationId", params.organisationId);
  if (params?.invoiceId) query.set("invoiceId", params.invoiceId);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiFetch<ListPlatformPaymentsResponse>(
    `/platform/payments${suffix}`,
    { method: "GET" },
    "Unable to load payments.",
  );
}

export async function createPlatformPayment(
  payload: CreatePlatformPaymentPayload,
) {
  return apiFetch<ApiPlatformPayment>(
    "/platform/payments",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to create payment.",
  );
}

export async function markPlatformPaymentSuccessful(id: string) {
  return apiFetch<ApiPlatformPayment>(
    `/platform/payments/${id}/mark-successful`,
    { method: "POST" },
    "Unable to mark payment successful.",
  );
}

export async function markPlatformPaymentFailed(
  id: string,
  payload?: { failureReason?: string },
) {
  return apiFetch<ApiPlatformPayment>(
    `/platform/payments/${id}/mark-failed`,
    {
      method: "POST",
      body: JSON.stringify(payload ?? {}),
    },
    "Unable to mark payment failed.",
  );
}
