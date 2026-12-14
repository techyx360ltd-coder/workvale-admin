"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { FileSpreadsheet, FileText } from "lucide-react";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { ADMIN_ICON_STROKE } from "@/components/ui/admin-icon";
import { CustomSelect } from "@/components/ui/custom-select";
import { TablePagination } from "@/components/ui/table-pagination";
import {
  formatReportTimestamp,
  getPlatformReportDemo,
  healthStyles,
  platformReportPeriodOptions,
  platformReportQuickTabs,
  type CannedPlatformReport,
  type PlatformHealth,
  type PlatformReportPeriod,
  type PlatformReportQuickTab,
  type PlatformTrendPoint,
  type ServiceHealthRow,
  type SupportSnapshotRow,
  type UsageByPlanRow,
} from "@/lib/demo-platform-reports";
import { toast } from "@/lib/toast";

function HealthPill({ health }: { health: PlatformHealth }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${healthStyles[health]}`}
    >
      {health}
    </span>
  );
}

function PriorityPill({
  priority,
}: {
  priority: SupportSnapshotRow["priority"];
}) {
  const styles: Record<SupportSnapshotRow["priority"], string> = {
    Low: "bg-surface text-muted",
    Medium: "bg-[#e8f4ff] text-[#1769ad]",
    High: "bg-[#fff4e5] text-warning",
    Urgent: "bg-[#fdecee] text-danger",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[priority]}`}
    >
      {priority}
    </span>
  );
}

function TypePill({ type }: { type: SupportSnapshotRow["type"] }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        type === "Complaint"
          ? "bg-[#fdecee] text-danger"
          : "bg-[#e8f9ea] text-primary"
      }`}
    >
      {type}
    </span>
  );
}

function ActivityTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ dataKey?: string; value?: number; color?: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const names: Record<string, string> = {
    apiCalls: "API calls",
    activity: "Admin events",
    tickets: "Tickets opened",
    storageGb: "Storage (GB)",
  };
  return (
    <div className="rounded-xl border border-border bg-white px-3 py-2 text-sm shadow-[0_8px_24px_rgba(5,28,61,0.08)]">
      <p className="font-semibold text-navy">{label}</p>
      {payload.map((entry) => (
        <p key={String(entry.dataKey)} style={{ color: entry.color }}>
          {names[String(entry.dataKey)] ?? entry.dataKey}:{" "}
          {(entry.value ?? 0).toLocaleString()}
        </p>
      ))}
    </div>
  );
}

function ActivityChart({ data }: { data: PlatformTrendPoint[] }) {
  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -4, bottom: 0 }}>
          <defs>
            <linearGradient id="apiFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#08BB1E" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#08BB1E" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="activityFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1769ad" stopOpacity={0.28} />
              <stop offset="100%" stopColor="#1769ad" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E6E7EE" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#59697F", fontSize: 12 }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#59697F", fontSize: 12 }}
          />
          <Tooltip content={<ActivityTooltip />} />
          <Area
            type="monotone"
            dataKey="apiCalls"
            stroke="#08BB1E"
            fill="url(#apiFill)"
            strokeWidth={2}
          />
          <Area
            type="monotone"
            dataKey="activity"
            stroke="#1769ad"
            fill="url(#activityFill)"
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function UsageChart({ data }: { data: UsageByPlanRow[] }) {
  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E6E7EE" />
          <XAxis
            dataKey="plan"
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#59697F", fontSize: 12 }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#59697F", fontSize: 12 }}
          />
          <Tooltip content={<ActivityTooltip />} />
          <Bar dataKey="apiCalls" radius={[6, 6, 0, 0]}>
            {data.map((slice) => (
              <Cell key={slice.plan} fill={slice.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PlatformReportsPage() {
  const [period, setPeriod] = useState<PlatformReportPeriod>("30d");
  const [quickTab, setQuickTab] = useState<PlatformReportQuickTab>("all");
  const [search, setSearch] = useState("");
  const [health, setHealth] = useState<PlatformHealth | "all">("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);

  const demo = useMemo(() => getPlatformReportDemo(period), [period]);

  const filteredServices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return demo.services.filter((item) => {
      if (health !== "all" && item.health !== health) return false;
      if (quickTab === "reliability" && item.health === "Healthy") return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [demo.services, search, health, quickTab]);

  const tableTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return demo.tickets.filter((item) => {
      if (!q) return true;
      return (
        item.reference.toLowerCase().includes(q) ||
        item.companyName.toLowerCase().includes(q)
      );
    });
  }, [demo.tickets, search]);

  const showTickets = quickTab === "support";
  const showServices = !showTickets;
  const showUsage = quickTab === "all" || quickTab === "usage";

  const tableRows: Array<ServiceHealthRow | SupportSnapshotRow> = showServices
    ? filteredServices
    : showTickets
      ? tableTickets
      : [];

  const hasActiveFilters =
    Boolean(search.trim()) || health !== "all" || quickTab !== "all";

  const totalPages = Math.max(1, Math.ceil(tableRows.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return tableRows.slice(start, start + pageSize);
  }, [tableRows, currentPage, pageSize]);

  const canned = useMemo(() => {
    if (quickTab === "all") return demo.canned;
    const map: Record<
      Exclude<PlatformReportQuickTab, "all">,
      CannedPlatformReport["category"]
    > = {
      reliability: "Reliability",
      usage: "Usage",
      support: "Support",
    };
    return demo.canned.filter((item) => item.category === map[quickTab]);
  }, [demo.canned, quickTab]);

  function clearFilters() {
    setSearch("");
    setHealth("all");
    setQuickTab("all");
    setPage(1);
  }

  function generateReport(report: CannedPlatformReport, format: "CSV" | "PDF") {
    toast.success(
      `${format} export queued`,
      `${report.name} · demo download (API not wired yet).`,
    );
  }

  return (
    <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl">
          <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
            Platform Reports
          </h1>
          <p className="mt-1.5 text-sm text-muted sm:text-base">
            Reliability, API usage, and support volume across the WorkVale
            platform. Tenant growth and billing sit in the other report pages.
          </p>
        </div>
        <div className="w-full sm:w-48">
          <CustomSelect
            value={period}
            onChange={(value) => {
              setPeriod(value as PlatformReportPeriod);
              setPage(1);
            }}
            options={platformReportPeriodOptions}
            placement="bottom"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Uptime"
          value={`${demo.kpis.uptime.toFixed(2)}%`}
          hint={`${demo.kpis.incidents} incident${demo.kpis.incidents === 1 ? "" : "s"} in period`}
          hintTone={demo.kpis.incidents > 0 ? "warning" : "success"}
        />
        <StatCard
          label="API calls"
          value={demo.kpis.apiCalls.toLocaleString()}
          hint="Authenticated platform requests"
        />
        <StatCard
          label="Admin activity"
          value={demo.kpis.activityEvents.toLocaleString()}
          hint="Audited actions"
          hintTone="info"
        />
        <StatCard
          label="Open tickets"
          value={demo.kpis.openTickets.toLocaleString()}
          hint={`${demo.kpis.storageGb} GB storage used`}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-5">
        <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)] xl:col-span-3">
          <h2 className="text-base font-semibold text-navy">
            API calls and admin activity
          </h2>
          <p className="mt-1 text-sm text-muted">
            Request volume versus platform audit events for the selected period.
          </p>
          <div className="mt-4">
            <ActivityChart key={period} data={demo.trend} />
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted">
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-primary" />
              API calls
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#1769ad]" />
              Admin events
            </span>
          </div>
        </article>

        {showUsage ? (
          <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)] xl:col-span-2">
            <h2 className="text-base font-semibold text-navy">
              API calls by plan
            </h2>
            <p className="mt-1 text-sm text-muted">
              Request volume grouped by company subscription plan.
            </p>
            <UsageChart data={demo.usageByPlan} />
            <ul className="mt-2 space-y-1.5 text-sm">
              {demo.usageByPlan.map((slice) => (
                <li
                  key={slice.plan}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="inline-flex items-center gap-2 text-muted">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: slice.color }}
                    />
                    {slice.plan}
                  </span>
                  <span className="font-semibold text-navy">
                    {slice.apiCalls.toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          </article>
        ) : (
          <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)] xl:col-span-2">
            <h2 className="text-base font-semibold text-navy">Open tickets</h2>
            <p className="mt-1 text-sm text-muted">
              Active support and complaint volume.
            </p>
            <p className="mt-8 text-4xl font-bold tracking-tight text-navy">
              {demo.kpis.openTickets}
            </p>
            <p className="mt-2 text-sm text-muted">
              See Support & Complaints for the full queue.
            </p>
            <Link
              href="/support-complaints"
              className="mt-4 inline-flex text-sm font-semibold text-primary hover:underline"
            >
              Open ticket queue
            </Link>
          </article>
        )}
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold text-navy">
            {showTickets && !showServices
              ? "Support snapshot"
              : "Service health"}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {showTickets && !showServices
              ? "Open platform tickets in the selected period."
              : "Core services, billing rails, mail, and storage."}
          </p>
        </div>

        <div className="space-y-4 border-b border-border px-5 py-4">
          <div className="flex flex-wrap gap-2">
            {platformReportQuickTabs.map((tab) => {
              const active = quickTab === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => {
                    setQuickTab(tab.value);
                    setPage(1);
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
                    active
                      ? "bg-primary text-white"
                      : "bg-surface text-muted hover:text-navy"
                  }`}
                >
                  {tab.label}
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
                  showTickets && !showServices
                    ? "Search tickets or companies…"
                    : "Search services…"
                }
                className="h-10 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
              />
            </label>
            {showServices ? (
              <div className="w-full lg:w-52">
                <CustomSelect
                  value={health}
                  onChange={(value) => {
                    setHealth(value as PlatformHealth | "all");
                    setPage(1);
                  }}
                  options={[
                    { value: "all", label: "All health" },
                    { value: "Healthy", label: "Healthy" },
                    { value: "Degraded", label: "Degraded" },
                    { value: "Incident", label: "Incident" },
                  ]}
                />
              </div>
            ) : null}
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="text-sm font-semibold text-primary hover:underline"
              >
                Clear
              </button>
            ) : null}
          </div>
        </div>

        {showServices ? (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-surface text-xs font-semibold tracking-wide text-muted uppercase">
                  <tr>
                    <th className="px-5 py-3">Service</th>
                    <th className="px-5 py-3">Category</th>
                    <th className="px-5 py-3">Health</th>
                    <th className="px-5 py-3">Uptime</th>
                    <th className="px-5 py-3">Latency</th>
                    <th className="px-5 py-3">Incidents</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-5 py-16 text-center text-sm text-muted"
                      >
                        No services match these filters.
                      </td>
                    </tr>
                  ) : (
                    (paged as ServiceHealthRow[]).map((item) => (
                      <tr key={item.id} className="border-t border-border">
                        <td className="px-5 py-4 font-semibold text-navy">
                          {item.name}
                        </td>
                        <td className="px-5 py-4 text-navy">{item.category}</td>
                        <td className="px-5 py-4">
                          <HealthPill health={item.health} />
                        </td>
                        <td className="px-5 py-4 text-navy">
                          {item.uptime.toFixed(2)}%
                        </td>
                        <td className="px-5 py-4 text-navy">{item.latencyMs} ms</td>
                        <td className="px-5 py-4 font-semibold text-navy">
                          {item.incidents}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {paged.length > 0 ? (
              <TablePagination
                page={currentPage}
                pageSize={pageSize}
                totalItems={filteredServices.length}
                itemLabel="services"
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
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-surface text-xs font-semibold tracking-wide text-muted uppercase">
                  <tr>
                    <th className="px-5 py-3">Ticket</th>
                    <th className="px-5 py-3">Company</th>
                    <th className="px-5 py-3">Type</th>
                    <th className="px-5 py-3">Priority</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Opened</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-5 py-16 text-center text-sm text-muted"
                      >
                        No tickets match these filters.
                      </td>
                    </tr>
                  ) : (
                    (paged as SupportSnapshotRow[]).map((item) => (
                      <tr key={item.id} className="border-t border-border">
                        <td className="px-5 py-4">
                          <Link
                            href="/support-complaints"
                            className="font-semibold whitespace-nowrap text-navy hover:text-primary"
                          >
                            {item.reference}
                          </Link>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <span
                              className="flex h-9 w-9 items-center justify-center rounded-xl text-xs font-bold text-white"
                              style={{ backgroundColor: item.accent }}
                            >
                              {item.initials}
                            </span>
                            <span className="font-semibold text-navy">
                              {item.companyName}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <TypePill type={item.type} />
                        </td>
                        <td className="px-5 py-4">
                          <PriorityPill priority={item.priority} />
                        </td>
                        <td className="px-5 py-4 text-navy">{item.status}</td>
                        <td className="px-5 py-4 whitespace-nowrap text-navy">
                          {item.openedAt}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {paged.length > 0 ? (
              <TablePagination
                page={currentPage}
                pageSize={pageSize}
                totalItems={tableTickets.length}
                itemLabel="tickets"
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

      <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold text-navy">Canned reports</h2>
          <p className="mt-1 text-sm text-muted">
            Generate CSV or PDF extracts. Demo only until the reports API is
            wired.
          </p>
        </div>
        <ul className="divide-y divide-border">
          {canned.map((report) => (
            <li
              key={report.id}
              className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="font-semibold text-navy">{report.name}</p>
                <p className="mt-0.5 text-sm text-muted">{report.description}</p>
                <p className="mt-1 text-xs text-muted">
                  Last generated {formatReportTimestamp(report.lastGeneratedAt)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {report.formats.includes("CSV") ? (
                  <button
                    type="button"
                    onClick={() => generateReport(report, "CSV")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-sm font-semibold text-navy hover:bg-surface"
                  >
                    <FileSpreadsheet
                      className="h-4 w-4"
                      strokeWidth={ADMIN_ICON_STROKE}
                    />
                    CSV
                  </button>
                ) : null}
                {report.formats.includes("PDF") ? (
                  <button
                    type="button"
                    onClick={() => generateReport(report, "PDF")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-white hover:bg-primary-hover"
                  >
                    <FileText
                      className="h-4 w-4"
                      strokeWidth={ADMIN_ICON_STROKE}
                    />
                    PDF
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
  hintTone = "muted",
}: {
  label: string;
  value: string;
  hint: string;
  hintTone?: "muted" | "success" | "info" | "warning";
}) {
  const hintClass =
    hintTone === "success"
      ? "text-primary"
      : hintTone === "info"
        ? "text-[#1769ad]"
        : hintTone === "warning"
          ? "text-warning"
          : "text-muted";

  return (
    <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight text-navy">{value}</p>
      <p className={`mt-2 text-xs font-medium ${hintClass}`}>{hint}</p>
    </article>
  );
}