"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useMemo, useState } from "react";
import { RefreshCw, RotateCcw } from "lucide-react";
import { useAdminSession } from "@/components/dashboard/admin-session-provider";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { ADMIN_ICON_STROKE } from "@/components/ui/admin-icon";
import { CustomSelect } from "@/components/ui/custom-select";
import { DataTable } from "@/components/ui/data-table";
import { Pill, type PillTone } from "@/components/ui/pill";
import { StatCard } from "@/components/ui/stat-card";
import { TablePagination } from "@/components/ui/table-pagination";
import {
  listPlatformWebhookDeliveries,
  listPlatformWebhooks,
  retryPlatformWebhookDelivery,
  type ApiPlatformWebhook,
  type ApiPlatformWebhookDelivery,
  type ApiWebhookDeliveryStatus,
} from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import { toast } from "@/lib/toast";
import { useQueryErrorToast } from "@/lib/use-query-error-toast";

type WebhooksTab = "endpoints" | "deliveries";

const EMPTY_WEBHOOKS: ApiPlatformWebhook[] = [];
const EMPTY_DELIVERIES: ApiPlatformWebhookDelivery[] = [];

const deliveryTone: Record<ApiWebhookDeliveryStatus, PillTone> = {
  succeeded: "success",
  failed: "danger",
  pending: "warning",
};

const deliveryLabel: Record<ApiWebhookDeliveryStatus, string> = {
  succeeded: "Succeeded",
  failed: "Failed",
  pending: "Pending",
};

function formatDate(iso: string | null) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function WebhooksPage() {
  const queryClient = useQueryClient();
  const { can } = useAdminSession();
  const canRetry = can("platform_integrations.update");

  const [tab, setTab] = useState<WebhooksTab>("endpoints");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const webhooksQuery = useQuery({
    queryKey: queryKeys.developer.webhooks(),
    queryFn: () => listPlatformWebhooks(),
  });
  const deliveriesQuery = useQuery({
    queryKey: queryKeys.developer.deliveries(100),
    queryFn: () => listPlatformWebhookDeliveries(100),
  });
  useQueryErrorToast(webhooksQuery.error, "Could not load tenant webhooks");
  useQueryErrorToast(
    deliveriesQuery.error,
    "Could not load webhook deliveries",
  );

  const retryMutation = useMutation({
    mutationFn: (id: string) => {
      setRetryingId(id);
      return retryPlatformWebhookDelivery(id);
    },
    onSuccess: (updated) => {
      toast.success(
        "Delivery retried",
        updated?.status === "succeeded"
          ? "Webhook delivered successfully."
          : "Retry attempted — check the updated status.",
      );
      void queryClient.invalidateQueries({
        queryKey: queryKeys.developer.deliveries(100),
      });
    },
    onError: (err) => {
      toast.error(
        "Retry failed",
        err instanceof Error ? err.message : "Please try again.",
      );
    },
    onSettled: () => setRetryingId(null),
  });

  const webhooks = webhooksQuery.data?.items ?? EMPTY_WEBHOOKS;
  const deliveries = deliveriesQuery.data?.items ?? EMPTY_DELIVERIES;

  const filteredWebhooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return webhooks.filter((item) => {
      if (statusFilter === "active" && !item.isActive) return false;
      if (statusFilter === "paused" && item.isActive) return false;
      if (!q) return true;
      return (
        item.organisationName.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.url.toLowerCase().includes(q) ||
        item.events.some((ev) => ev.toLowerCase().includes(q))
      );
    });
  }, [webhooks, search, statusFilter]);

  const filteredDeliveries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return deliveries.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.organisationName.toLowerCase().includes(q) ||
        item.webhookName.toLowerCase().includes(q) ||
        item.event.toLowerCase().includes(q) ||
        (item.lastError ?? "").toLowerCase().includes(q)
      );
    });
  }, [deliveries, search, statusFilter]);

  const activeListLength =
    tab === "endpoints" ? filteredWebhooks.length : filteredDeliveries.length;
  const totalPages = Math.max(1, Math.ceil(activeListLength / pageSize));
  const currentPage = Math.min(page, totalPages);

  const pagedWebhooks = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredWebhooks.slice(start, start + pageSize);
  }, [filteredWebhooks, currentPage, pageSize]);

  const pagedDeliveries = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredDeliveries.slice(start, start + pageSize);
  }, [filteredDeliveries, currentPage, pageSize]);

  const hasFilters = Boolean(search.trim()) || statusFilter !== "all";
  const refreshing = webhooksQuery.isFetching || deliveriesQuery.isFetching;

  return (
    <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl">
          <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
            Webhooks
          </h1>
          <p className="mt-1.5 text-sm text-muted sm:text-base">
            Platform-wide view of tenant outbound webhooks and recent delivery
            attempts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            void webhooksQuery.refetch();
            void deliveriesQuery.refetch();
          }}
          disabled={refreshing}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-border bg-white px-3.5 py-2 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-50 sm:self-auto"
        >
          <RefreshCw
            className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
            strokeWidth={ADMIN_ICON_STROKE}
          />
          Refresh
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Webhook endpoints"
          value={
            webhooksQuery.isPending
              ? "—"
              : (webhooksQuery.data?.stats.total ?? 0)
          }
          hint={
            webhooksQuery.data
              ? `${webhooksQuery.data.stats.active} active · ${webhooksQuery.data.stats.paused} paused`
              : undefined
          }
        />
        <StatCard
          label="Succeeded deliveries"
          value={
            deliveriesQuery.isPending
              ? "—"
              : (deliveriesQuery.data?.stats.succeeded ?? 0)
          }
          hint="In last 100 attempts"
          tone="success"
        />
        <StatCard
          label="Failed deliveries"
          value={
            deliveriesQuery.isPending
              ? "—"
              : (deliveriesQuery.data?.stats.failed ?? 0)
          }
          hint="Can be retried below"
          tone="danger"
        />
        <StatCard
          label="Pending"
          value={
            deliveriesQuery.isPending
              ? "—"
              : (deliveriesQuery.data?.stats.pending ?? 0)
          }
          hint="Queued or awaiting retry"
          tone="warning"
        />
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <div className="space-y-4 border-b border-border px-5 py-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { value: "endpoints", label: "Endpoints" },
                { value: "deliveries", label: "Recent deliveries" },
              ] as const
            ).map((item) => {
              const active = tab === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => {
                    setTab(item.value);
                    setStatusFilter("all");
                    setPage(1);
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
                    active
                      ? "bg-primary text-white"
                      : "bg-surface text-muted hover:text-navy"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <label className="relative min-w-0 flex-1">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder={
                  tab === "endpoints"
                    ? "Search by company, name, URL or event…"
                    : "Search by company, webhook, event or error…"
                }
                className="h-10 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
              />
            </label>
            <div className="w-full lg:w-48">
              <CustomSelect
                value={statusFilter}
                onChange={(value) => {
                  setStatusFilter(value);
                  setPage(1);
                }}
                options={
                  tab === "endpoints"
                    ? [
                        { value: "all", label: "All statuses" },
                        { value: "active", label: "Active" },
                        { value: "paused", label: "Paused" },
                      ]
                    : [
                        { value: "all", label: "All statuses" },
                        { value: "succeeded", label: "Succeeded" },
                        { value: "failed", label: "Failed" },
                        { value: "pending", label: "Pending" },
                      ]
                }
              />
            </div>
            {hasFilters ? (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("all");
                  setPage(1);
                }}
                className="text-sm font-semibold text-primary hover:underline"
              >
                Clear
              </button>
            ) : null}
          </div>
        </div>

        {tab === "endpoints" ? (
          <>
            <DataTable
              caption="Tenant webhooks"
              rows={pagedWebhooks}
              rowKey={(item) => item.id}
              emptyMessage={
                webhooksQuery.isPending
                  ? "Loading webhooks…"
                  : webhooks.length === 0
                    ? "No tenant webhooks have been configured yet."
                    : "No webhooks match these filters."
              }
              columns={[
                {
                  id: "company",
                  header: "Company",
                  cell: (item) => (
                    <Link
                      href={`/companies/${item.organisationId}`}
                      className="font-semibold text-navy hover:text-primary"
                    >
                      {item.organisationName}
                    </Link>
                  ),
                },
                {
                  id: "endpoint",
                  header: "Endpoint",
                  cell: (item) => (
                    <div className="max-w-xs">
                      <p className="font-semibold text-navy">{item.name}</p>
                      <p className="truncate font-mono text-xs text-muted">
                        {item.url}
                      </p>
                    </div>
                  ),
                },
                {
                  id: "events",
                  header: "Events",
                  cell: (item) =>
                    item.events.length === 0 ? (
                      <span className="text-xs text-muted">All events</span>
                    ) : (
                      <div className="flex max-w-xs flex-wrap gap-1">
                        {item.events.slice(0, 2).map((ev) => (
                          <span
                            key={ev}
                            className="rounded-md bg-surface px-1.5 py-0.5 font-mono text-[11px] text-navy"
                          >
                            {ev}
                          </span>
                        ))}
                        {item.events.length > 2 ? (
                          <span className="rounded-md bg-surface px-1.5 py-0.5 text-[11px] text-muted">
                            +{item.events.length - 2}
                          </span>
                        ) : null}
                      </div>
                    ),
                },
                {
                  id: "secret",
                  header: "Secret",
                  className: "font-mono text-xs text-muted",
                  cell: (item) => `${item.secretPrefix}…`,
                },
                {
                  id: "status",
                  header: "Status",
                  cell: (item) => (
                    <Pill tone={item.isActive ? "success" : "muted"}>
                      {item.isActive ? "Active" : "Paused"}
                    </Pill>
                  ),
                },
                {
                  id: "created",
                  header: "Created",
                  className: "whitespace-nowrap text-xs text-muted",
                  cell: (item) => formatDate(item.createdAt),
                },
              ]}
            />
            {pagedWebhooks.length > 0 ? (
              <TablePagination
                page={currentPage}
                pageSize={pageSize}
                totalItems={filteredWebhooks.length}
                itemLabel="webhooks"
                onPageChange={setPage}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setPage(1);
                }}
              />
            ) : null}
          </>
        ) : (
          <>
            <DataTable
              caption="Webhook deliveries"
              rows={pagedDeliveries}
              rowKey={(item) => item.id}
              emptyMessage={
                deliveriesQuery.isPending
                  ? "Loading deliveries…"
                  : deliveries.length === 0
                    ? "No webhook deliveries recorded yet."
                    : "No deliveries match these filters."
              }
              columns={[
                {
                  id: "company",
                  header: "Company",
                  cell: (item) => (
                    <Link
                      href={`/companies/${item.organisationId}`}
                      className="font-semibold text-navy hover:text-primary"
                    >
                      {item.organisationName}
                    </Link>
                  ),
                },
                {
                  id: "event",
                  header: "Event",
                  cell: (item) => (
                    <div>
                      <p className="font-mono text-xs font-semibold text-navy">
                        {item.event}
                      </p>
                      <p className="text-xs text-muted">{item.webhookName}</p>
                    </div>
                  ),
                },
                {
                  id: "status",
                  header: "Status",
                  cell: (item) => (
                    <Pill tone={deliveryTone[item.status]}>
                      {deliveryLabel[item.status]}
                      {item.lastResponseCode
                        ? ` (${item.lastResponseCode})`
                        : ""}
                    </Pill>
                  ),
                },
                {
                  id: "attempts",
                  header: "Attempts",
                  className: "text-navy",
                  cell: (item) => item.attempts,
                },
                {
                  id: "error",
                  header: "Last error",
                  cell: (item) => (
                    <p className="max-w-xs truncate text-xs text-muted">
                      {item.lastError ?? "—"}
                    </p>
                  ),
                },
                {
                  id: "created",
                  header: "Time",
                  className: "whitespace-nowrap text-xs text-muted",
                  cell: (item) => formatDate(item.deliveredAt ?? item.createdAt),
                },
                {
                  id: "actions",
                  header: "",
                  className: "text-right",
                  cell: (item) =>
                    canRetry && item.status !== "succeeded" ? (
                      <button
                        type="button"
                        disabled={
                          retryMutation.isPending && retryingId === item.id
                        }
                        onClick={() => retryMutation.mutate(item.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold text-navy hover:bg-surface disabled:opacity-50"
                      >
                        <RotateCcw
                          className="h-3.5 w-3.5"
                          strokeWidth={ADMIN_ICON_STROKE}
                        />
                        {retryMutation.isPending && retryingId === item.id
                          ? "Retrying…"
                          : "Retry"}
                      </button>
                    ) : null,
                },
              ]}
            />
            {pagedDeliveries.length > 0 ? (
              <TablePagination
                page={currentPage}
                pageSize={pageSize}
                totalItems={filteredDeliveries.length}
                itemLabel="deliveries"
                onPageChange={setPage}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setPage(1);
                }}
              />
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}
