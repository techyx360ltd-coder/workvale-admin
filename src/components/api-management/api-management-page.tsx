"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useMemo, useState } from "react";
import { RefreshCw, ShieldOff } from "lucide-react";
import { useAdminSession } from "@/components/dashboard/admin-session-provider";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { ADMIN_ICON_STROKE } from "@/components/ui/admin-icon";
import { CustomSelect } from "@/components/ui/custom-select";
import { DataTable } from "@/components/ui/data-table";
import { ConfirmDialog } from "@/components/ui/modal";
import { Pill, type PillTone } from "@/components/ui/pill";
import { StatCard } from "@/components/ui/stat-card";
import { TablePagination } from "@/components/ui/table-pagination";
import {
  listPlatformApiKeys,
  revokePlatformApiKey,
  type ApiPlatformApiKey,
  type ApiPlatformApiKeyStatus,
} from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import { toast } from "@/lib/toast";
import { useQueryErrorToast } from "@/lib/use-query-error-toast";

const EMPTY_KEYS: ApiPlatformApiKey[] = [];

const statusTone: Record<ApiPlatformApiKeyStatus, PillTone> = {
  active: "success",
  expired: "warning",
  revoked: "danger",
};

const statusLabel: Record<ApiPlatformApiKeyStatus, string> = {
  active: "Active",
  expired: "Expired",
  revoked: "Revoked",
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

export function ApiManagementPage() {
  const queryClient = useQueryClient();
  const { can } = useAdminSession();
  const canRevoke = can("platform_integrations.update");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    ApiPlatformApiKeyStatus | "all"
  >("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [confirmKey, setConfirmKey] = useState<ApiPlatformApiKey | null>(null);

  const keysQuery = useQuery({
    queryKey: queryKeys.developer.apiKeys(),
    queryFn: () => listPlatformApiKeys(),
  });
  useQueryErrorToast(keysQuery.error, "Could not load tenant API keys");

  const revokeMutation = useMutation({
    mutationFn: (id: string) => revokePlatformApiKey(id),
    onSuccess: (updated) => {
      toast.success(
        "API key revoked",
        `${updated.name} (${updated.keyPrefix}…) can no longer authenticate.`,
      );
      setConfirmKey(null);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.developer.apiKeys(),
      });
    },
    onError: (err) => {
      toast.error(
        "Revoke failed",
        err instanceof Error ? err.message : "Please try again.",
      );
    },
  });

  const items = keysQuery.data?.items ?? EMPTY_KEYS;
  const stats = keysQuery.data?.stats;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.organisationName.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.keyPrefix.toLowerCase().includes(q) ||
        item.scopes.some((scope) => scope.toLowerCase().includes(q))
      );
    });
  }, [items, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const hasFilters = Boolean(search.trim()) || statusFilter !== "all";

  return (
    <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl">
          <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
            API Management
          </h1>
          <p className="mt-1.5 text-sm text-muted sm:text-base">
            Platform-wide view of tenant API keys. Full secrets are never
            stored; only prefixes are shown.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void keysQuery.refetch()}
          disabled={keysQuery.isFetching}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-border bg-white px-3.5 py-2 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-50 sm:self-auto"
        >
          <RefreshCw
            className={`h-4 w-4 ${keysQuery.isFetching ? "animate-spin" : ""}`}
            strokeWidth={ADMIN_ICON_STROKE}
          />
          Refresh
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total keys"
          value={keysQuery.isPending ? "—" : (stats?.total ?? 0)}
          hint="Across all companies"
        />
        <StatCard
          label="Active"
          value={keysQuery.isPending ? "—" : (stats?.active ?? 0)}
          hint="Valid and not revoked"
          tone="success"
        />
        <StatCard
          label="Expired"
          value={keysQuery.isPending ? "—" : (stats?.expired ?? 0)}
          hint="Past expiry date"
          tone="warning"
        />
        <StatCard
          label="Revoked"
          value={keysQuery.isPending ? "—" : (stats?.revoked ?? 0)}
          hint="Disabled by tenant or platform"
          tone="danger"
        />
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <div className="flex flex-col gap-3 border-b border-border px-5 py-4 lg:flex-row lg:items-center">
          <label className="relative min-w-0 flex-1">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search by company, key name, prefix or scope…"
              className="h-10 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
            />
          </label>
          <div className="w-full lg:w-48">
            <CustomSelect
              value={statusFilter}
              onChange={(value) => {
                setStatusFilter(value as ApiPlatformApiKeyStatus | "all");
                setPage(1);
              }}
              options={[
                { value: "all", label: "All statuses" },
                { value: "active", label: "Active" },
                { value: "expired", label: "Expired" },
                { value: "revoked", label: "Revoked" },
              ]}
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

        <DataTable
          caption="Tenant API keys"
          rows={paged}
          rowKey={(item) => item.id}
          emptyMessage={
            keysQuery.isPending
              ? "Loading API keys…"
              : items.length === 0
                ? "No tenant API keys have been created yet."
                : "No API keys match these filters."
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
              id: "key",
              header: "Key",
              cell: (item) => (
                <div>
                  <p className="font-semibold text-navy">{item.name}</p>
                  <p className="font-mono text-xs text-muted">
                    {item.keyPrefix}…
                  </p>
                </div>
              ),
            },
            {
              id: "scopes",
              header: "Scopes",
              cell: (item) =>
                item.scopes.length === 0 ? (
                  <span className="text-xs text-muted">—</span>
                ) : (
                  <div className="flex max-w-xs flex-wrap gap-1">
                    {item.scopes.slice(0, 3).map((scope) => (
                      <span
                        key={scope}
                        className="rounded-md bg-surface px-1.5 py-0.5 font-mono text-[11px] text-navy"
                      >
                        {scope}
                      </span>
                    ))}
                    {item.scopes.length > 3 ? (
                      <span className="rounded-md bg-surface px-1.5 py-0.5 text-[11px] text-muted">
                        +{item.scopes.length - 3}
                      </span>
                    ) : null}
                  </div>
                ),
            },
            {
              id: "status",
              header: "Status",
              cell: (item) => (
                <Pill tone={statusTone[item.status]}>
                  {statusLabel[item.status]}
                </Pill>
              ),
            },
            {
              id: "lastUsed",
              header: "Last used",
              className: "whitespace-nowrap text-xs text-muted",
              cell: (item) => formatDate(item.lastUsedAt),
            },
            {
              id: "expires",
              header: "Expires",
              className: "whitespace-nowrap text-xs text-muted",
              cell: (item) =>
                item.expiresAt ? formatDate(item.expiresAt) : "Never",
            },
            {
              id: "actions",
              header: "",
              className: "text-right",
              cell: (item) =>
                canRevoke && item.status !== "revoked" ? (
                  <button
                    type="button"
                    onClick={() => setConfirmKey(item)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-danger/30 px-2.5 py-1.5 text-xs font-semibold text-danger hover:bg-danger/5"
                  >
                    <ShieldOff
                      className="h-3.5 w-3.5"
                      strokeWidth={ADMIN_ICON_STROKE}
                    />
                    Revoke
                  </button>
                ) : null,
            },
          ]}
        />

        {paged.length > 0 ? (
          <TablePagination
            page={currentPage}
            pageSize={pageSize}
            totalItems={filtered.length}
            itemLabel="keys"
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
          />
        ) : null}
      </section>

      {confirmKey ? (
        <ConfirmDialog
          title="Revoke tenant API key?"
          description={`Revoking "${confirmKey.name}" (${confirmKey.keyPrefix}…) for ${confirmKey.organisationName} will immediately block any integration using it.`}
          confirmLabel="Revoke key"
          tone="danger"
          busy={revokeMutation.isPending}
          busyLabel="Revoking…"
          onConfirm={() => revokeMutation.mutate(confirmKey.id)}
          onCancel={() => setConfirmKey(null)}
        />
      ) : null}
    </div>
  );
}
