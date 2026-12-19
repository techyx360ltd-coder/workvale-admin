"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Topbar } from "@/components/dashboard/topbar";
import { useRealtimeSocket } from "@/components/dashboard/realtime-provider";
import {
  listInAppNotifications,
  markAllInAppNotificationsRead,
  markInAppNotificationRead,
  type ApiInAppNotification,
} from "@/lib/api";
import { toast } from "@/lib/toast";

export function AdminNotificationsPage() {
  const socket = useRealtimeSocket();
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [items, setItems] = useState<ApiInAppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listInAppNotifications({
        unreadOnly: filter === "unread",
      });
      setItems(res.items ?? []);
    } catch (err) {
      toast.error(
        "Unable to load notifications",
        err instanceof Error ? err.message : "Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!socket) return;
    const onCreated = () => void load();
    socket.on("notification.created", onCreated);
    return () => {
      socket.off("notification.created", onCreated);
    };
  }, [socket, load]);

  async function markOneRead(id: string) {
    try {
      await markInAppNotificationRead(id);
      setItems((prev) =>
        filter === "unread"
          ? prev.filter((item) => item.id !== id)
          : prev.map((item) =>
              item.id === id
                ? { ...item, readAt: new Date().toISOString() }
                : item,
            ),
      );
    } catch (err) {
      toast.error(
        "Unable to mark read",
        err instanceof Error ? err.message : "Try again.",
      );
    }
  }

  async function markAllRead() {
    setMarkingAll(true);
    try {
      await markAllInAppNotificationsRead();
      toast.success("All caught up", "All notifications marked as read.");
      await load();
    } catch (err) {
      toast.error(
        "Action failed",
        err instanceof Error ? err.message : "Try again.",
      );
    } finally {
      setMarkingAll(false);
    }
  }

  const unreadCount = items.filter((item) => !item.readAt).length;

  return (
    <>
      <Topbar breadcrumb="Account / Notifications" />
      <div className="space-y-6 px-6 pt-8 pb-10 lg:px-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-navy">Notifications</h1>
            <p className="mt-1 text-sm text-muted">
              Platform alerts, support updates, and system activity.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-border bg-white p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setFilter("all")}
                className={`rounded-lg px-3 py-1.5 transition ${
                  filter === "all"
                    ? "bg-primary text-white"
                    : "text-navy hover:bg-surface"
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setFilter("unread")}
                className={`rounded-lg px-3 py-1.5 transition ${
                  filter === "unread"
                    ? "bg-primary text-white"
                    : "text-navy hover:bg-surface"
                }`}
              >
                Unread
              </button>
            </div>
            <button
              type="button"
              disabled={markingAll || unreadCount === 0}
              onClick={() => void markAllRead()}
              className="rounded-xl border border-border bg-white px-4 py-2 text-xs font-semibold text-navy hover:bg-surface disabled:opacity-50"
            >
              {markingAll ? "Marking…" : "Mark all read"}
            </button>
          </div>
        </div>

        <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          {loading ? (
            <p className="px-6 py-12 text-center text-sm text-muted">
              Loading notifications…
            </p>
          ) : items.length === 0 ? (
            <p className="px-6 py-12 text-center text-sm text-muted">
              {filter === "unread"
                ? "No unread notifications."
                : "No notifications yet."}
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {items.map((item) => {
                const isUnread = !item.readAt;
                const link =
                  typeof item.data?.href === "string" ? item.data.href : null;
                return (
                  <li
                    key={item.id}
                    className={`flex flex-wrap items-start justify-between gap-4 px-6 py-4 ${
                      isUnread ? "bg-[#e8f9ea]/40" : ""
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        {isUnread ? (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />
                        ) : null}
                        <p className="text-sm font-semibold text-navy">
                          {item.title}
                        </p>
                      </div>
                      {item.body ? (
                        <p className="mt-1 text-sm text-muted">{item.body}</p>
                      ) : null}
                      <p className="mt-1.5 text-xs text-muted">
                        {new Date(item.createdAt).toLocaleString("en-GB")}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {link ? (
                        <Link
                          href={link}
                          onClick={() => {
                            if (isUnread) void markOneRead(item.id);
                          }}
                          className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-navy hover:bg-surface"
                        >
                          Open
                        </Link>
                      ) : null}
                      {isUnread ? (
                        <button
                          type="button"
                          onClick={() => void markOneRead(item.id)}
                          className="rounded-lg px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/10"
                        >
                          Mark read
                        </button>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
