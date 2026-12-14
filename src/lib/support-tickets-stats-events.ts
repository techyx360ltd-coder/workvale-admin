export type SupportTicketsStatsSnapshot = {
  open: number;
  unread: number;
};

export const SUPPORT_TICKETS_STATS_EVENT = "admin-support-tickets-stats";

/** @deprecated Use emitSupportTicketsStats */
export const SUPPORT_TICKETS_OPEN_COUNT_EVENT = SUPPORT_TICKETS_STATS_EVENT;

export function emitSupportTicketsStats(stats: SupportTicketsStatsSnapshot) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(SUPPORT_TICKETS_STATS_EVENT, { detail: stats }),
  );
}

export function emitSupportTicketsOpenCount(open: number, unread?: number) {
  emitSupportTicketsStats({
    open,
    unread: unread ?? 0,
  });
}