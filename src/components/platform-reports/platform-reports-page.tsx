"use client";

import { useQuery } from "@tanstack/react-query";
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
import { DataTable } from "@/components/ui/data-table";
import { Pill, type PillTone } from "@/components/ui/pill";
import { StatCard } from "@/components/ui/stat-card";
import { TablePagination } from "@/components/ui/table-pagination";
import { getPlatformHealth, getPlatformReport } from "@/lib/api";
import {
  cannedPlatformReports,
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
} from "@/lib/platform-reports";
import { queryKeys } from "@/lib/query-keys";
import { canExportCanned, runCannedExport } from "@/lib/report-exports";
import { toast } from "@/lib/toast";
import { useQueryErrorToast } from "@/lib/use-query-error-toast";

const EMPTY_TICKETS: SupportSnapshotRow[] = [];

const healthTone: Record<PlatformHealth, PillTone> = {
  Healthy: "success",
  Degraded: "warning",
  Down: "danger",
};

const healthLabel: Record<"up" | "degraded" | "down", PlatformHealth> = {
  up: "Healthy",
  degraded: "Degraded",
  down: "Down",
};

const priorityTone: Record<SupportSnapshotRow["priority"], PillTone> = {
  Low: "muted",
  Medium: "info",
  High: "warning",
  Urgent: "danger",
};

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
    activity: "Audit events",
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
            <linearGradient id="activityFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1769ad" stopOpacity={0.28} />
              <stop offset="100%" stopColor="#1769ad" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="ticketsFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#08BB1E" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#08BB1E" stopOpacity={0.02} />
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
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#59697F", fontSize: 12 }}
          />
          <Tooltip content={<ActivityTooltip />} />
          <Area
            type="monotone"
            dataKey="activity"
            stroke="#1769ad"
            fill="url(#activityFill)"
            strokeWidth={2}
          />
          <Area
            type="monotone"
            dataKey="tickets"
            stroke="#08BB1E"
            fill="url(#ticketsFill)"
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
          <Bar dataKey="storageGb" radius={[6, 6, 0, 0]}>
            {data.map((slice) => (
              <Cell key={slice.plan} fill={slice.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function ChartEmpty({ message }: { message: string }) {
  return (
    <div className="flex h-[240px] items-center justify-center rounded-xl bg-surface px-6 text-center text-sm text-muted">
      {message}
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

  const reportQuery = useQuery({
    queryKey: queryKeys.reports.platform(period),
    queryFn: () => getPlatformReport(period),
  });
  const healthQuery = useQuery({
    queryKey: queryKeys.health.platform(),
    queryFn: () => getPlatformHealth(),
  });
  useQueryErrorToast(reportQuery.error, "Could not load the platform report");
  useQueryErrorToast(healthQuery.error, "Could not load service health");

  const report = reportQuery.data;
  const tickets = report?.tickets ?? EMPTY_TICKETS;
  const healthChecks = healthQuery.data?.checks;

  const services = useMemo<ServiceHealthRow[]>(
    () =>
      (healthChecks ?? []).map((check) => ({
        id: check.name,
        name: check.name,
        health: healthLabel[check.status],
        latencyMs: check.latencyMs ?? null,
        detail: check.detail,
      })),
    [healthChecks],
  );

  const filteredServices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((item) => {
      if (health !== "all" && item.health !== health) return false;
      if (quickTab === "reliability" && item.health === "Healthy") return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.detail.toLowerCase().includes(q)
      );
    });
  }, [services, search, health, quickTab]);

  const tableTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((item) => {
      if (!q) return true;
      return (
        item.reference.toLowerCase().includes(q) ||
        item.companyName.toLowerCase().includes(q)
      );
    });
  }, [tickets, search]);

  const showTickets = quickTab === "support";
  const showServices = !showTickets;
  const showUsage = quickTab === "all" || quickTab === "usage";

  const tableRows: Array<ServiceHealthRow | SupportSnapshotRow> = showServices
    ? filteredServices
    : tableTickets;

  const hasActiveFilters =
    Boolean(search.trim()) || health !== "all" || quickTab !== "all";

  const totalPages = Math.max(1, Math.ceil(tableRows.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return tableRows.slice(start, start + pageSize);
  }, [tableRows, currentPage, pageSize]);

  const canned = useMemo(() => {
    if (quickTab === "all") return cannedPlatformReports;
    const map: Record<
      Exclude<PlatformReportQuickTab, "all">,
      CannedPlatformReport["category"]
    > = {
      reliability: "Reliability",
      usage: "Usage",
      support: "Support",
    };
    return cannedPlatformReports.filter(
      (item) => item.category === map[quickTab],
    );
  }, [quickTab]);

  const servicesUp = healthQuery.data
    ? `${healthQuery.data.servicesUp}/${healthQuery.data.servicesTotal} services up now`
    : undefined;

  function clearFilters() {
    setSearch("");
    setHealth("all");
    setQuickTab("all");
    setPage(1);
  }

  async function generateReport(report: CannedPlatformReport, format: "CSV" | "PDF") {
    try {
      await runCannedExport(report.id, format);
      toast.success(`${format} report downloaded`, report.name);
    } catch (error) {
      toast.error(
        "Export failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  return (
    <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl">
          <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
            Platform Reports
          </h1>
          <p className="mt-1.5 text-sm text-muted sm:text-base">
            Service health, platform activity, storage, and support volume
            across WorkVale. Tenant growth and billing sit in the other report
            pages.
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
          value="Not tracked yet"
          hint={servicesUp ?? "No uptime or incident history is stored yet"}
        />
        <StatCard
          label="API calls"
          value="Not tracked yet"
          hint="Requests are not counted per company yet"
        />
        <StatCard
          label="Platform activity"
          value={
            reportQuery.isPending ? "—" : (report?.kpis.activityEvents ?? 0)
          }
          hint="Audited actions in period"
          tone="info"
        />
        <StatCard
          label="Open tickets"
          value={reportQuery.isPending ? "—" : (report?.kpis.openTickets ?? 0)}
          hint={
            report ? `${report.kpis.storageGb} GB documents stored` : undefined
          }
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-5">
        <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)] xl:col-span-3">
          <h2 className="text-base font-semibold text-navy">
            Platform activity and support tickets
          </h2>
          <p className="mt-1 text-sm text-muted">
            Audit events and new tickets for the selected period. API call
            volume is not tracked yet.
          </p>
          <div className="mt-4">
            <ActivityChart key={period} data={report?.trend ?? []} />
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted">
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#1769ad]" />
              Audit events
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-primary" />
              Tickets opened
            </span>
          </div>
        </article>

        {showUsage ? (
          <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)] xl:col-span-2">
            <h2 className="text-base font-semibold text-navy">
              Storage by plan
            </h2>
            <p className="mt-1 text-sm text-muted">
              Employee document storage grouped by subscription plan. API calls
              by plan are not tracked yet.
            </p>
            {report && report.usageByPlan.some((row) => row.storageGb > 0) ? (
              <UsageChart data={report.usageByPlan} />
            ) : (
              <ChartEmpty
                message={
                  reportQuery.isPending
                    ? "Loading…"
                    : "No documents stored yet."
                }
              />
            )}
            <ul className="mt-2 space-y-1.5 text-sm">
              {(report?.usageByPlan ?? []).map((slice) => (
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
                    {slice.companies} compan
                    {slice.companies === 1 ? "y" : "ies"} ·{" "}
                    {slice.storageGb} GB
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
              {reportQuery.isPending ? "—" : (report?.kpis.openTickets ?? 0)}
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
            {showTickets ? "Support snapshot" : "Service health"}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {showTickets
              ? "Tickets that are open, in progress, or waiting on the company."
              : "Live checks run when this page loads. Uptime and incident history are not tracked yet."}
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
                  showTickets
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
                    { value: "Down", label: "Down" },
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
            <DataTable
              caption="Service health"
              rows={paged as ServiceHealthRow[]}
              rowKey={(item) => item.id}
              emptyMessage={
                healthQuery.isPending
                  ? "Checking services…"
                  : healthQuery.isError
                    ? "Could not reach the health endpoint."
                    : "No services match these filters."
              }
              columns={[
                {
                  id: "service",
                  header: "Service",
                  className: "font-semibold text-navy",
                  cell: (item) => item.name,
                },
                {
                  id: "health",
                  header: "Health",
                  cell: (item) => (
                    <Pill tone={healthTone[item.health]}>{item.health}</Pill>
                  ),
                },
                {
                  id: "latency",
                  header: "Latency",
                  className: "text-navy",
                  cell: (item) =>
                    item.latencyMs != null ? `${item.latencyMs} ms` : "—",
                },
                {
                  id: "detail",
                  header: "Detail",
                  className: "text-muted",
                  cell: (item) => item.detail,
                },
              ]}
            />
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
            <DataTable
              caption="Support tickets"
              rows={paged as SupportSnapshotRow[]}
              rowKey={(item) => item.id}
              emptyMessage={
                reportQuery.isPending
                  ? "Loading tickets…"
                  : tickets.length === 0
                    ? "No open tickets."
                    : "No tickets match these filters."
              }
              columns={[
                {
                  id: "ticket",
                  header: "Ticket",
                  cell: (item) => (
                    <Link
                      href="/support-complaints"
                      className="font-semibold whitespace-nowrap text-navy hover:text-primary"
                    >
                      {item.reference}
                    </Link>
                  ),
                },
                {
                  id: "company",
                  header: "Company",
                  cell: (item) => (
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
                  ),
                },
                {
                  id: "type",
                  header: "Type",
                  cell: (item) => (
                    <Pill
                      tone={item.type === "Complaint" ? "danger" : "success"}
                    >
                      {item.type}
                    </Pill>
                  ),
                },
                {
                  id: "priority",
                  header: "Priority",
                  cell: (item) => (
                    <Pill tone={priorityTone[item.priority]}>
                      {item.priority}
                    </Pill>
                  ),
                },
                {
                  id: "status",
                  header: "Status",
                  className: "text-navy",
                  cell: (item) => item.status,
                },
                {
                  id: "opened",
                  header: "Opened",
                  className: "whitespace-nowrap text-navy",
                  cell: (item) => item.openedAt.slice(0, 10),
                },
              ]}
            />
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
            Generate CSV or PDF extracts. Reports without a live export are
            disabled until they are built.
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
              </div>
              <div className="flex flex-wrap gap-2">
                {report.formats.includes("CSV") ? (
                  <button
                    type="button"
                    disabled={!canExportCanned(report.id, "CSV")}
                    onClick={() => generateReport(report, "CSV")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-sm font-semibold text-navy hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50"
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
                    disabled={!canExportCanned(report.id, "PDF")}
                    onClick={() => generateReport(report, "PDF")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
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
