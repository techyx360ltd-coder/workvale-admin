"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { CloseIcon } from "@/components/icons";
import { CustomSelect } from "@/components/ui/custom-select";
import { TablePagination } from "@/components/ui/table-pagination";
import {
  downloadPlatformAuditLogsCsv,
  listPlatformAuditLogs,
  type ApiAuditLogItem,
} from "@/lib/api";
import { toast } from "@/lib/toast";

type TimeRange = "24h" | "7d" | "30d" | "all";

const timeRangeOptions = [
  { value: "24h", label: "Last 24 hours" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "all", label: "All time" },
];

function computeFromIso(range: TimeRange): string | undefined {
  if (range === "all") return undefined;
  const hours = range === "24h" ? 24 : range === "7d" ? 24 * 7 : 24 * 30;
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
}

function formatDateTime(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AuditLogsPage() {
  const [items, setItems] = useState<ApiAuditLogItem[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [timeRange, setTimeRange] = useState<TimeRange>("30d");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [detail, setDetail] = useState<ApiAuditLogItem | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listPlatformAuditLogs({
        search: search.trim() || undefined,
        action: actionFilter.trim() || undefined,
        from: computeFromIso(timeRange),
        page,
        limit: pageSize,
      });
      setItems(res.items);
      setTotalItems(res.meta.total);
    } catch (error) {
      toast.error(
        "Could not load audit logs",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [search, actionFilter, timeRange, page, pageSize]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  useEffect(() => {
    setPage(1);
  }, [search, actionFilter, timeRange, pageSize]);

  async function handleExport() {
    setExporting(true);
    try {
      await downloadPlatformAuditLogsCsv({
        search: search.trim() || undefined,
        action: actionFilter.trim() || undefined,
        from: computeFromIso(timeRange),
      });
      toast.success("Export downloaded", "Audit logs CSV download started.");
    } catch (error) {
      toast.error(
        "Export failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy">
            Audit Logs
          </h1>
          <p className="mt-1 text-sm text-muted">
            Live platform-wide security and operational activity trail.
          </p>
        </div>
        <button
          type="button"
          disabled={exporting}
          onClick={() => void handleExport()}
          className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
        >
          {exporting ? "Exporting…" : "Export CSV"}
        </button>
      </div>

      <div className="rounded-2xl border border-border bg-white p-4 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search action, entity, or metadata…"
              className="w-full rounded-xl border border-border bg-white py-2.5 pr-3 pl-10 text-sm text-navy outline-none focus:border-primary"
            />
          </div>
          <input
            type="text"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            placeholder="Filter by action (e.g. auth.login, invoice)…"
            className="w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-navy outline-none focus:border-primary"
          />
          <CustomSelect
            value={timeRange}
            onChange={(val) => setTimeRange(val as TimeRange)}
            options={timeRangeOptions}
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-surface/60 text-xs font-semibold tracking-wide text-muted uppercase">
                <th className="px-5 py-3.5">Timestamp</th>
                <th className="px-5 py-3.5">Event</th>
                <th className="px-5 py-3.5">Actor</th>
                <th className="px-5 py-3.5">Company</th>
                <th className="px-5 py-3.5 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-muted">
                    Loading audit logs…
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-muted">
                    No audit log entries match your filters.
                  </td>
                </tr>
              ) : (
                items.map((row) => (
                  <tr key={row.id} className="hover:bg-surface/40">
                    <td className="px-5 py-3.5 whitespace-nowrap text-xs text-muted">
                      {formatDateTime(row.createdAt)}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-navy">{row.title}</p>
                      <p className="text-xs text-muted">
                        <code>{row.action}</code>
                        {row.detail ? ` · ${row.detail}` : ""}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-navy">
                        {row.actorName || "System"}
                      </p>
                      {row.actorEmail ? (
                        <p className="text-xs text-muted">{row.actorEmail}</p>
                      ) : null}
                    </td>
                    <td className="px-5 py-3.5">
                      {row.organisationId && row.organisationName ? (
                        <Link
                          href={`/companies/${row.organisationId}`}
                          className="font-medium text-primary hover:underline"
                        >
                          {row.organisationName}
                        </Link>
                      ) : (
                        <span className="text-xs text-muted">Platform</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setDetail(row)}
                        className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-navy hover:bg-surface"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <TablePagination
          page={page}
          pageSize={pageSize}
          totalItems={totalItems}
          onPageChange={setPage}
          onPageSizeChange={(next) => {
            setPageSize(next);
            setPage(1);
          }}
        />
      </div>

      {detail ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/40 p-4">
          <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-navy">{detail.title}</h3>
                <p className="text-xs text-muted">
                  <code>{detail.action}</code> · {formatDateTime(detail.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetail(null)}
                className="rounded-lg p-1.5 text-muted hover:bg-surface hover:text-navy"
                aria-label="Close"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>
            <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted">Actor</dt>
                <dd className="font-medium text-navy">
                  {detail.actorName || "System"}
                  {detail.actorEmail ? ` (${detail.actorEmail})` : ""}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Company</dt>
                <dd className="font-medium text-navy">
                  {detail.organisationName || "Platform"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Entity</dt>
                <dd className="font-medium text-navy">
                  {detail.entityType || "—"} {detail.entityId ? `(${detail.entityId})` : ""}
                </dd>
              </div>
            </dl>
            {detail.metadata && Object.keys(detail.metadata).length > 0 ? (
              <div className="mt-4">
                <p className="text-xs font-semibold text-muted uppercase">
                  Metadata
                </p>
                <pre className="mt-1.5 max-h-60 overflow-auto rounded-xl bg-surface p-3 text-xs text-navy">
                  {JSON.stringify(detail.metadata, null, 2)}
                </pre>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
