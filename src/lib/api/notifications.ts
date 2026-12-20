import { apiFetch } from "./client";

export type ApiInAppNotification = {
  id: string;
  type: string;
  title: string;
  body: string;
  data: Record<string, unknown>;
  organisationId: string | null;
  readAt: string | null;
  createdAt: string;
};

export type ListInAppNotificationsResponse = {
  items: ApiInAppNotification[];
};

export async function getNotificationsUnreadCount() {
  return apiFetch<{ count: number }>(
    "/notifications/unread-count",
    { method: "GET" },
    "Unable to load notification count.",
  );
}

export async function listInAppNotifications(params?: { unreadOnly?: boolean }) {
  const query = new URLSearchParams();
  if (params?.unreadOnly) query.set("unreadOnly", "true");
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiFetch<ListInAppNotificationsResponse>(
    `/notifications${suffix}`,
    { method: "GET" },
    "Unable to load notifications.",
  );
}
