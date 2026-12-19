"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Socket } from "socket.io-client";
import {
  getSupportTicketsStats,
  type ApiInAppNotification,
} from "@/lib/api";
import { useAdminSession } from "@/components/dashboard/admin-session-provider";
import { createRealtimeSocket } from "@/lib/realtime";
import {
  SUPPORT_TICKETS_STATS_EVENT,
  type SupportTicketsStatsSnapshot,
} from "@/lib/support-tickets-stats-events";

type SupportTicketStatsContextValue = SupportTicketsStatsSnapshot & {
  refresh: () => Promise<void>;
};

const SupportTicketStatsContext =
  createContext<SupportTicketStatsContextValue | null>(null);

export function SupportTicketStatsProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [stats, setStats] = useState<SupportTicketsStatsSnapshot>({
    open: 0,
    unread: 0,
  });
  const socketRef = useRef<Socket | null>(null);
  const canReadSupport = useAdminSession().can("support_tickets.read");

  const refresh = useCallback(async () => {
    if (!canReadSupport) return;
    try {
      const result = await getSupportTicketsStats();
      setStats({ open: result.open, unread: result.unread });
    } catch {
      // Keep the last known counts on transient failures.
    }
  }, [canReadSupport]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    function onLocalUpdate(event: Event) {
      const detail = (event as CustomEvent<SupportTicketsStatsSnapshot>).detail;
      if (
        typeof detail?.open === "number" &&
        typeof detail?.unread === "number"
      ) {
        setStats(detail);
      } else if (typeof detail?.open === "number") {
        setStats((current) => ({ ...current, open: detail.open }));
      }
    }

    window.addEventListener(SUPPORT_TICKETS_STATS_EVENT, onLocalUpdate);
    return () => {
      window.removeEventListener(SUPPORT_TICKETS_STATS_EVENT, onLocalUpdate);
    };
  }, []);

  useEffect(() => {
    function onFocus() {
      void refresh();
    }
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refresh]);

  useEffect(() => {
    if (!canReadSupport) return;
    const socket = createRealtimeSocket();
    socketRef.current = socket;

    socket.on("connect", () => {
      void refresh();
    });

    socket.on(
      "support_ticket.stats",
      (payload: { open?: number; unread?: number }) => {
        setStats((current) => ({
          open:
            typeof payload.open === "number" ? payload.open : current.open,
          unread:
            typeof payload.unread === "number"
              ? payload.unread
              : current.unread,
        }));
      },
    );

    socket.on("notification.created", (payload: ApiInAppNotification) => {
      if (payload.type.startsWith("support_ticket.")) {
        void refresh();
      }
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [canReadSupport, refresh]);

  const value = useMemo(
    () => ({
      ...stats,
      refresh,
    }),
    [stats, refresh],
  );

  return (
    <SupportTicketStatsContext.Provider value={value}>
      {children}
    </SupportTicketStatsContext.Provider>
  );
}

export function useSupportTicketStats() {
  const context = useContext(SupportTicketStatsContext);
  if (!context) {
    throw new Error(
      "useSupportTicketStats must be used within SupportTicketStatsProvider",
    );
  }
  return context;
}

export function SupportTicketUnreadBadge({
  className = "",
  inline = false,
}: {
  className?: string;
  /** When false, positions as an overlay badge (e.g. top bar icon). */
  inline?: boolean;
}) {
  const { unread } = useSupportTicketStats();
  if (unread <= 0) return null;
  const label = unread > 99 ? "99+" : String(unread);
  return (
    <span
      className={`inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white ${
        inline ? "" : "absolute -top-1 -right-1"
      } ${className}`}
    >
      {label}
    </span>
  );
}