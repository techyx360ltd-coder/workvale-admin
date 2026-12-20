import { apiFetch, extractErrorMessage, sessionFetch } from "./client";
import type { ApiErrorBody } from "./client";
import type { ApiInAppNotification } from "./notifications";

export type ApiDirectoryUser = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  status: string;
  organisationId: string | null;
  isPlatformUser: boolean;
};

export async function listDirectoryUsers() {
  return apiFetch<ApiDirectoryUser[]>(
    "/users",
    { method: "GET" },
    "Unable to load users.",
  );
}

export type ApiSupportTicketType = "support" | "complaint";

export type ApiSupportTicketStatus =
  | "open"
  | "in_progress"
  | "waiting_on_company"
  | "resolved"
  | "closed";

export type ApiSupportTicketPriority = "low" | "medium" | "high" | "urgent";

export type ApiSupportTicketCategory =
  | "billing"
  | "access"
  | "verification"
  | "technical"
  | "account"
  | "other";

export type ApiSupportTicketAttachment = {
  fileName: string;
  mimeType: string | null;
  fileSize: number | null;
  downloadPath: string;
};

export type ApiSupportTicketNote = {
  id: string;
  authorName: string;
  body: string;
  internal: boolean;
  fromCompany: boolean;
  createdAt: string;
  attachment: ApiSupportTicketAttachment | null;
};

export type ApiSupportTicket = {
  id: string;
  reference: string;
  type: ApiSupportTicketType;
  subject: string;
  description: string;
  status: ApiSupportTicketStatus;
  priority: ApiSupportTicketPriority;
  category: ApiSupportTicketCategory;
  organisationId: string;
  organisationName: string | null;
  organisationInitials: string | null;
  primaryColour: string | null;
  requesterName: string;
  requesterEmail: string;
  assigneeUserId: string | null;
  assigneeName: string | null;
  createdAt: string;
  updatedAt: string;
  notes: ApiSupportTicketNote[];
};

export type ApiSupportTicketStats = {
  total: number;
  open: number;
  inProgress: number;
  urgent: number;
  resolved: number;
  unread?: number;
};

export type ListSupportTicketsResponse = {
  items: ApiSupportTicket[];
  stats: ApiSupportTicketStats;
};

export type CreateSupportTicketPayload = {
  type: ApiSupportTicketType;
  subject: string;
  description: string;
  priority?: ApiSupportTicketPriority;
  category?: ApiSupportTicketCategory;
  organisationId: string;
  requesterName: string;
  requesterEmail: string;
  assigneeUserId?: string;
};

export type UpdateSupportTicketPayload = {
  subject?: string;
  description?: string;
  status?: ApiSupportTicketStatus;
  priority?: ApiSupportTicketPriority;
  category?: ApiSupportTicketCategory;
  assigneeUserId?: string | null;
};

export async function getSupportTicketsStats() {
  return apiFetch<{ open: number; urgent: number; unread: number }>(
    "/platform/support-tickets/stats",
    { method: "GET" },
    "Unable to load support ticket stats.",
  );
}

export async function markSupportTicketNotificationsRead(ticketId: string) {
  return apiFetch<{ updated: number; unread: number }>(
    `/notifications/support-tickets/${ticketId}/mark-read`,
    { method: "POST" },
    "Unable to mark support ticket notifications as read.",
  );
}

export async function listSupportTickets(params?: {
  type?: ApiSupportTicketType;
  status?: ApiSupportTicketStatus;
  priority?: ApiSupportTicketPriority;
  category?: ApiSupportTicketCategory;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.type) query.set("type", params.type);
  if (params?.status) query.set("status", params.status);
  if (params?.priority) query.set("priority", params.priority);
  if (params?.category) query.set("category", params.category);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiFetch<ListSupportTicketsResponse>(
    `/platform/support-tickets${suffix}`,
    { method: "GET" },
    "Unable to load support tickets.",
  );
}

export async function createSupportTicket(payload: CreateSupportTicketPayload) {
  return apiFetch<ApiSupportTicket>(
    "/platform/support-tickets",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to create support ticket.",
  );
}

export async function updateSupportTicket(
  id: string,
  payload: UpdateSupportTicketPayload,
) {
  return apiFetch<ApiSupportTicket>(
    `/platform/support-tickets/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
    "Unable to update support ticket.",
  );
}

export async function addSupportTicketNote(
  id: string,
  payload: { body?: string; internal?: boolean; attachment?: File | null },
) {
  const form = new FormData();
  if (payload.body?.trim()) form.append("body", payload.body.trim());
  if (payload.internal !== undefined) {
    form.append("internal", String(payload.internal));
  }
  if (payload.attachment) form.append("attachment", payload.attachment);

  return apiFetch<ApiSupportTicket>(
    `/platform/support-tickets/${id}/notes`,
    {
      method: "POST",
      body: form,
    },
    "Unable to add note.",
  );
}

export async function markInAppNotificationRead(id: string) {
  return apiFetch<ApiInAppNotification>(
    `/notifications/${id}/read`,
    { method: "POST" },
    "Unable to mark notification as read.",
  );
}

export async function markAllInAppNotificationsRead() {
  return apiFetch<{ updated: number }>(
    "/notifications/read-all",
    { method: "POST" },
    "Unable to mark notifications as read.",
  );
}

export async function downloadSupportAttachment(
  downloadPath: string,
  fileName: string,
) {
  const response = await sessionFetch(downloadPath, { method: "GET" });

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new Error(
      extractErrorMessage(data, "Unable to download attachment."),
    );
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
