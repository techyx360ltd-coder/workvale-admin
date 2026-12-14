"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { CloseIcon } from "@/components/icons";
import { CustomSelect } from "@/components/ui/custom-select";
import { TablePagination } from "@/components/ui/table-pagination";
import {
  auditDomainOptions,
  auditLogsToCsv,
  auditOutcomeOptions,
  auditQuickTabs,
  auditTimeRangeOptions,
  demoAuditLogs,
  formatAuditDateTime,
  formatRelativeAuditTime,
  getAuditStats,
  isWithinAuditTimeRange,
  matchesAuditQuickTab,
  type AuditDomain,
  type AuditLogRecord,
  type AuditOutcome,
  type AuditQuickTab,
  type AuditTimeRange,
} from "@/lib/demo-audit-logs";
import { toast } from "@/lib/toast";

const domainStyles: Record<AuditDomain, string> = {
  Auth: "bg-[#fdecee] text-danger",
  Access: "bg-[#f3e8ff] text-[#7c3aed]",
  Companies: "bg-[#e8f4ff] text-[#1769ad]",
  Billing: "bg-[#fff4e5] text-warning",
  Workforce: "bg-[#e8f9ea] text-primary",
  Settings: "bg-surface text-muted",
  Support: "bg-[#eef2ff] text-[#3b5bdb]",
  System: "bg-surface text-navy",
};

const outcomeStyles: Record<AuditOutcome, string> = {
  success: "bg-[#e8f9ea] text-primary",
  denied: "bg-[#fdecee] text-danger",
  failure: "bg-[#fff4e5] text-warning",
};

export function AuditLogsPage() {
  const [search, setSearch] = useState("");
  const [quickTab, setQuickTab] = useState<AuditQuickTab>("all");
  const [domain, setDomain] = useState<AuditDomain | "all">("all");
  const [outcome, setOutcome] = useState<AuditOutcome | "all">("all");
  const [timeRange, setTimeRange] = useState<AuditTimeRange>("7d");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [detail, setDetail] = useState<AuditLogRecord | null>(null);

  const stats = useMemo(() => getAuditStats(demoAuditLogs), []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = new Date();

    return demoAuditLogs.filter((row) => {
      if (!matchesAuditQuickTab(row, quickTab)) return false;
      if (domain !== "all" && row.domain !== domain) return false;
      if (outcome !== "all" && row.outcome !== outcome) return false;
      if (!isWithinAuditTimeRange(row.createdAt, timeRange, now)) return false;
      if (!q) return true;
      return (
        row.title.toLowerCase().includes(q) ||
        row.summary.toLowerCase().includes(q) ||
        row.action.toLowerCase().includes(q) ||
        row.actorName.toLowerCase().includes(q) ||
        (row.actorEmail?.toLowerCase().includes(q) ?? false) ||
        (row.organisationName?.toLowerCase().includes(q) ?? false) ||
        (row.ip?.toLowerCase().includes(q) ?? false) ||
        row.entityId.toLowerCase().includes(q)
      );
    });
  }, [search, quickTab, domain, outcome, timeRange]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    quickTab !== "all" ||
    domain !== "all" ||
    outcome !== "all" ||
    timeRange !== "7d";

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [search, quickTab, domain, outcome, timeRange, pageSize]);

  function clearFilters() {
    setSearch("");
    setQuickTab("all");
    setDomain("all");
    setOutcome("all");
    setTimeRange("7d");
    setPage(1);
  }

  function exportCsv() {
    const csv = auditLogsToCsv(filtered);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const stamp = new Date().toISOString().slice(0, 10);
    const link = document.createElement("a");
    link.href = url;
    link.download = `workvale-audit-logs-${stamp}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success(
      "Export started",
      `${filtered.length} event${filtered.length === 1 ? "" : "s"} from this filter set.`,
    );
  }

  return (
    <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
            Audit Logs
          </h1>
          <p className="mt-1.5 text-sm text-muted sm:text-base">
            Immutable trail of platform mutations, sign-ins, and denied access.
            Operational recency lives under Platform Activity.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/platform-activity"
            className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
          >
            Platform activity
          </Link>
          <Link
            href="/security-access"
            className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
          >
            Security settings
          </Link>
          <button
            type="button"
            onClick={exportCsv}
            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            Export CSV
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Events today"
          value={stats.today}
          hint="Since midnight, demo clock"
        />
        <StatCard
          label="Security events"
          value={stats.security}
          hint="Auth and access domain"
        />
        <StatCard
          label="Denied / failed"
          value={stats.denied}
          hint="Lockouts, blocks, delivery errors"
        />
        <StatCard
          label="Unique actors"
          value={stats.actors}
          hint="Staff, tenants, and system jobs"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {auditQuickTabs.map((tab) => {
          const active = quickTab === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => setQuickTab(tab.value)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
                active
                  ? "bg-navy text-white"
                  : "bg-white text-muted ring-1 ring-border hover:text-navy"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full max-w-md">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search action, actor, company, IP, or entity…"
            className="h-11 w-full rounded-xl border border-border bg-white pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary"
          />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="w-full sm:w-40">
            <CustomSelect
              value={domain}
              onChange={(value) => setDomain(value as AuditDomain | "all")}
              options={auditDomainOptions}
              placement="bottom"
            />
          </div>
          <div className="w-full sm:w-40">
            <CustomSelect
              value={outcome}
              onChange={(value) => setOutcome(value as AuditOutcome | "all")}
              options={auditOutcomeOptions}
              placement="bottom"
            />
          </div>
          <div className="w-full sm:w-40">
            <CustomSelect
              value={timeRange}
              onChange={(value) => setTimeRange(value as AuditTimeRange)}
              options={auditTimeRangeOptions}
              placement="bottom"
            />
          </div>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="h-11 rounded-xl px-3 text-sm font-semibold text-primary hover:underline"
            >
              Clear filters
            </button>
          ) : null}
        </div>
      </div>

      <article className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold text-navy">Event log</h2>
          <p className="text-sm text-muted">
            {filtered.length} event{filtered.length === 1 ? "" : "s"} matching
            current filters. Demo data until the audit list API is wired.
          </p>
        </div>

        {paged.length === 0 ? (
          <div className="px-5 py-14 text-center text-sm text-muted">
            No audit events match these filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-surface text-xs font-semibold tracking-wide text-muted uppercase">
                <tr>
                  <th className="px-5 py-3">When</th>
                  <th className="px-5 py-3">Actor</th>
                  <th className="px-5 py-3">Event</th>
                  <th className="px-5 py-3">Company</th>
                  <th className="px-5 py-3">Outcome</th>
                  <th className="px-5 py-3">IP</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((row) => (
                  <tr
                    key={row.id}
                    className="cursor-pointer border-t border-border hover:bg-surface/60"
                    onClick={() => setDetail(row)}
                  >
                    <td className="px-5 py-3 whitespace-nowrap">
                      <p className="font-semibold text-navy">
                        {formatRelativeAuditTime(row.createdAt)}
                      </p>
                      <p className="text-xs text-muted">
                        {formatAuditDateTime(row.createdAt)}
                      </p>
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-semibold text-navy">{row.actorName}</p>
                      <p className="text-xs text-muted">
                        {row.actorRole}
                        {row.actorEmail ? ` · ${row.actorEmail}` : ""}
                      </p>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-navy">{row.title}</p>
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${domainStyles[row.domain]}`}
                        >
                          {row.domain}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-muted">{row.summary}</p>
                    </td>
                    <td className="px-5 py-3">
                      {row.organisationId && row.organisationName ? (
                        <Link
                          href={`/companies/${row.organisationId}`}
                          onClick={(event) => event.stopPropagation()}
                          className="font-semibold text-primary hover:underline"
                        >
                          {row.organisationName}
                        </Link>
                      ) : (
                        <span className="text-muted">Platform</span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${outcomeStyles[row.outcome]}`}
                      >
                        {row.outcome}
                      </span>
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-navy">
                      {row.ip ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <TablePagination
          page={currentPage}
          pageSize={pageSize}
          totalItems={filtered.length}
          itemLabel="events"
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </article>

      {detail ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy/40 p-4 sm:items-center">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="audit-detail-title"
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-[0_24px_60px_rgba(5,28,61,0.18)]"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                  Audit event
                </p>
                <h3
                  id="audit-detail-title"
                  className="mt-1 text-lg font-semibold text-navy"
                >
                  {detail.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetail(null)}
                aria-label="Close"
                className="rounded-lg p-1.5 text-primary transition hover:bg-primary/10"
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <span
                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${domainStyles[detail.domain]}`}
              >
                {detail.domain}
              </span>
              <span
                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${outcomeStyles[detail.outcome]}`}
              >
                {detail.outcome}
              </span>
            </div>

            <dl className="mt-5 space-y-3 text-sm">
              <DetailRow label="Action" value={detail.action} mono />
              <DetailRow label="Summary" value={detail.summary} />
              <DetailRow
                label="When"
                value={`${formatRelativeAuditTime(detail.createdAt)} · ${formatAuditDateTime(detail.createdAt)}`}
              />
              <DetailRow
                label="Actor"
                value={
                  detail.actorEmail
                    ? `${detail.actorName} · ${detail.actorEmail}`
                    : `${detail.actorName} (${detail.actorKind})`
                }
              />
              <DetailRow label="Role" value={detail.actorRole} />
              <DetailRow
                label="Company"
                value={
                  detail.organisationId && detail.organisationName ? (
                    <Link
                      href={`/companies/${detail.organisationId}`}
                      className="font-semibold text-primary hover:underline"
                    >
                      {detail.organisationName}
                    </Link>
                  ) : (
                    "Platform-wide"
                  )
                }
              />
              <DetailRow
                label="Entity"
                value={`${detail.entityType} · ${detail.entityId}`}
                mono
              />
              <DetailRow label="IP" value={detail.ip ?? "—"} mono />
              <DetailRow
                label="User agent"
                value={detail.userAgent ?? "—"}
              />
            </dl>

            <div className="mt-5">
              <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                Metadata
              </p>
              <pre className="mt-2 overflow-x-auto rounded-xl bg-surface p-3 text-xs text-navy">
                {JSON.stringify(detail.metadata, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: number | string;
  hint: string;
}) {
  return (
    <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight text-navy">{value}</p>
      <p className="mt-2 text-xs font-medium text-muted">{hint}</p>
    </article>
  );
}

function DetailRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="grid gap-1 sm:grid-cols-[120px_1fr] sm:gap-3">
      <dt className="text-muted">{label}</dt>
      <dd
        className={`font-medium text-navy ${
          mono ? "break-all font-mono text-xs" : ""
        }`}
      >
        {value}
      </dd>
    </div>
  );
}
