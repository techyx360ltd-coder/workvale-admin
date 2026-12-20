import { apiFetch } from "./client";
import type { ApiPlatformActivityItem } from "./activity";

export type ListPlatformActivityResponse = {
  items: ApiPlatformActivityItem[];
};

export async function listPlatformActivity(params?: { limit?: number }) {
  const query = new URLSearchParams();
  if (params?.limit) query.set("limit", String(params.limit));
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiFetch<ListPlatformActivityResponse>(
    `/platform/activity${suffix}`,
    { method: "GET" },
    "Unable to load recent activity.",
  );
}

export type ApiAnnouncementStatus =
  | "draft"
  | "scheduled"
  | "published"
  | "archived";

export type ApiAnnouncementPriority = "info" | "important" | "critical";

export type ApiAnnouncementAudience =
  | "all_companies"
  | "active_companies"
  | "trial_companies"
  | "past_due_companies"
  | "custom";

export type ApiAnnouncementChannel =
  | "in_app"
  | "email"
  | "in_app_and_email";

export type ApiAnnouncement = {
  id: string;
  title: string;
  summary: string;
  body: string;
  status: ApiAnnouncementStatus;
  priority: ApiAnnouncementPriority;
  audience: ApiAnnouncementAudience;
  targetOrganisationId: string | null;
  targetOrganisationName: string | null;
  channel: ApiAnnouncementChannel;
  authorUserId: string | null;
  authorName: string | null;
  publishAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ApiAnnouncementStats = {
  total: number;
  published: number;
  scheduled: number;
  drafts: number;
  archived: number;
};

export type ListPlatformAnnouncementsResponse = {
  items: ApiAnnouncement[];
  stats: ApiAnnouncementStats;
};

export type CreateAnnouncementPayload = {
  title: string;
  summary: string;
  body: string;
  status?: ApiAnnouncementStatus;
  priority?: ApiAnnouncementPriority;
  audience?: ApiAnnouncementAudience;
  targetOrganisationId?: string;
  channel?: ApiAnnouncementChannel;
  publishAt?: string | null;
  expiresAt?: string | null;
};

export type UpdateAnnouncementPayload = Partial<CreateAnnouncementPayload>;

export async function listPlatformAnnouncements(params?: {
  status?: ApiAnnouncementStatus;
  priority?: ApiAnnouncementPriority;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.priority) query.set("priority", params.priority);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiFetch<ListPlatformAnnouncementsResponse>(
    `/platform/announcements${suffix}`,
    { method: "GET" },
    "Unable to load announcements.",
  );
}

export async function createPlatformAnnouncement(
  payload: CreateAnnouncementPayload,
) {
  return apiFetch<ApiAnnouncement>(
    "/platform/announcements",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to create announcement.",
  );
}

export async function updatePlatformAnnouncement(
  id: string,
  payload: UpdateAnnouncementPayload,
) {
  return apiFetch<ApiAnnouncement>(
    `/platform/announcements/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
    "Unable to update announcement.",
  );
}

export async function publishPlatformAnnouncement(id: string) {
  return apiFetch<ApiAnnouncement>(
    `/platform/announcements/${id}/publish`,
    { method: "POST" },
    "Unable to publish announcement.",
  );
}
