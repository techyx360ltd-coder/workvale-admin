import { apiFetch } from "./client";
import type { ApiAnnouncement } from "./announcements";
import type { ApiOrganisationBillingHistoryItem } from "./organisations";

export async function listOrganisationBillingHistory(
  id: string,
): Promise<{ items: ApiOrganisationBillingHistoryItem[] }> {
  return apiFetch<{ items: ApiOrganisationBillingHistoryItem[] }>(
    `/organisations/${id}/billing-history`,
    { method: "GET" },
    "Unable to load billing history.",
  );
}

export type ApiInviteStatus =
  | "pending"
  | "accepted"
  | "expired"
  | "revoked";

export type ApiInvite = {
  id: string;
  email: string;
  role: string;
  status: ApiInviteStatus;
  firstName: string | null;
  lastName: string | null;
  organisationId: string | null;
  organisationName: string | null;
  expiresAt: string;
  acceptedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ApiInviteStats = {
  pending: number;
  accepted: number;
  expired: number;
  revoked: number;
  sent: number;
};

export type ListInvitesResponse = {
  items: ApiInvite[];
  stats: ApiInviteStats;
};

export async function listInvites(params?: {
  status?: ApiInviteStatus;
  organisationId?: string;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.organisationId) query.set("organisationId", params.organisationId);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiFetch<ListInvitesResponse>(
    `/users/invites${suffix}`,
    { method: "GET" },
    "Unable to load invites.",
  );
}

export type ResendInviteResponse = ApiInvite & {
  inviteToken?: string;
  inviteUrl?: string;
};

export async function resendInvite(id: string) {
  return apiFetch<ResendInviteResponse>(
    `/users/invites/${id}/resend`,
    { method: "POST" },
    "Unable to resend invite.",
  );
}

export async function archivePlatformAnnouncement(id: string) {
  return apiFetch<ApiAnnouncement>(
    `/platform/announcements/${id}/archive`,
    { method: "POST" },
    "Unable to archive announcement.",
  );
}

export async function deletePlatformAnnouncement(id: string) {
  return apiFetch<{ id: string; deleted: true }>(
    `/platform/announcements/${id}`,
    { method: "DELETE" },
    "Unable to delete announcement.",
  );
}
