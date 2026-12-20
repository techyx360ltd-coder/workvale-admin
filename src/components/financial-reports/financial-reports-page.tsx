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
  Pie,
  PieChart,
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
import { getFinancialReport } from "@/lib/api";
import {
  cannedFinancialReports,
  financialReportPeriodOptions,
  financialReportQuickTabs,
  formatMoney,
  type AgingSlice,
  type CannedFinancialReport,
  type FinancialReportPeriod,
  type FinancialReportQuickTab,
  type FinancialTrendPoint,
  type InvoiceAgingStatus,
  type OutstandingInvoiceRow,
  type PlanRevenueSlice,
} from "@/lib/financial-reports";
import { queryKeys } from "@/lib/query-keys";
import { canExportCanned, runCannedExport } from "@/lib/report-exports";
import { toast } from "@/lib/toast";
import { useQueryErrorToast } from "@/lib/use-query-error-toast";

const EMPTY_INVOICES: OutstandingInvoiceRow[] = [];

function ChartEmpty({ message }: { message: string }) {
  return (
    <div className="flex h-[240px] items-center justify-center rounded-xl bg-surface text-sm text-muted">
      {message}
    </div>
  );
}

const invoiceStatusTone: Record<OutstandingInvoiceRow["status"], PillTone> = {
  Open: "info",
  "Past due": "danger",
  "Partially paid": "warning",
};

function MoneyTooltip({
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
    collected: "Collected",
    outstanding: "Outstanding",
    refunds: "Refunds",
    mrr: "MRR",
    amount: "Amount",
  };
  return (
    <div className="rounded-xl border border-border bg-white px-3 py-2 text-sm shadow-[0_8px_24px_rgba(5,28,61,0.08)]">
      <p className="font-semibold text-navy">{label}</p>
      {payload.map((entry) => (
        <p key={String(entry.dataKey)} style={{ color: entry.color }}>
          {names[String(entry.dataKey)] ?? entry.dataKey}:{" "}
          {formatMoney(entry.value ?? 0)}
        </p>
      ))}
    </div>
  );
}

function CollectionsChart({ data }: { data: FinancialTrendPoint[] }) {
  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -4, bottom: 0 }}>
          <defs>
            <linearGradient id="collectedFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#08BB1E" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#08BB1E" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="outstandingFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F5A623" stopOpacity={0.28} />
              <stop offset="100%" stopColor="#F5A623" stopOpacity={0.02} />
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
            tickFormatter={(value) =>
              value >= 1_000_000
                ? `${(value / 1_000_000).toFixed(1)}m`
                : `${Math.round(value / 1000)}k`
            }
          />
          <Tooltip content={<MoneyTooltip />} />
          <Area
            type="monotone"
            dataKey="collected"
            stroke="#08BB1E"
            fill="url(#collectedFill)"
            strokeWidth={2}
          />
          <Area
            type="monotone"
            dataKey="outstanding"
            stroke="#F5A623"
            fill="url(#outstandingFill)"
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function PlanChart({ data }: { data: PlanRevenueSlice[] }) {
  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="mrr"
            nameKey="plan"
            innerRadius={58}
            outerRadius={86}
            paddingAngle={3}
          >
            {data.map((slice) => (
              <Cell key={slice.plan} fill={slice.color} />
            ))}
          </Pie>
          <Tooltip content={<MoneyTooltip />} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

function AgingChart({ data }: { data: AgingSlice[] }) {
  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E6E7EE" />
          <XAxis
            dataKey="bucket"
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#59697F", fontSize: 12 }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#59697F", fontSize: 12 }}
            tickFormatter={(value) => `${Math.round(value / 1000)}k`}
          />
          <Tooltip content={<MoneyTooltip />} />
          <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
            {data.map((slice) => (
              <Cell key={slice.bucket} fill={slice.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function FinancialReportsPage() {
  const [period, setPeriod] = useState<FinancialReportPeriod>("30d");
  const [quickTab, setQuickTab] = useState<FinancialReportQuickTab>("all");
  const [search, setSearch] = useState("");
  const [aging, setAging] = useState<InvoiceAgingStatus | "all">("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);

  const reportQuery = useQuery({
    queryKey: queryKeys.reports.financial(period),
    queryFn: () => getFinancialReport(period),
  });
  useQueryErrorToast(reportQuery.error, "Could not load the financial report");
  const report = reportQuery.data;
  const invoices = report?.invoices ?? EMPTY_INVOICES;
  const money = (value: number | undefined) =>
    reportQuery.isPending ? "—" : formatMoney(value ?? 0);

  const tableInvoices = useMemo(() => {
    if (quickTab === "collected" || quickTab === "refunds") return [];
    const q = search.trim().toLowerCase();
    return invoices.filter((item) => {
      if (aging !== "all" && item.aging !== aging) return false;
      if (quickTab === "outstanding" && item.status === "Open") return false;
      if (!q) return true;
      return (
        item.companyName.toLowerCase().includes(q) ||
        item.invoiceNumber.toLowerCase().includes(q) ||
        (item.plan ?? "").toLowerCase().includes(q)
      );
    });
  }, [invoices, search, aging, quickTab]);

  const hasActiveFilters =
    Boolean(search.trim()) || aging !== "all" || quickTab !== "all";

  const totalPages = Math.max(1, Math.ceil(tableInvoices.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return tableInvoices.slice(start, start + pageSize);
  }, [tableInvoices, currentPage, pageSize]);

  const canned = useMemo(() => {
    if (quickTab === "all") return cannedFinancialReports;
    const map: Record<
      Exclude<FinancialReportQuickTab, "all">,
      CannedFinancialReport["category"]
    > = {
      collected: "Collected",
      outstanding: "Outstanding",
      refunds: "Refunds",
    };
    return cannedFinancialReports.filter(
      (item) => item.category === map[quickTab],
    );
  }, [quickTab]);

  function clearFilters() {
    setSearch("");
    setAging("all");
    setQuickTab("all");
    setPage(1);
  }

  async function generateReport(report: CannedFinancialReport, format: "CSV" | "PDF") {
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
            Financial Reports
          </h1>
          <p className="mt-1.5 text-sm text-muted sm:text-base">
            Collections, receivables, refunds, and MRR across platform
            subscriptions. Operational metrics live under Business Reports.
          </p>
        </div>
        <div className="w-full sm:w-48">
          <CustomSelect
            value={period}
            onChange={(value) => {
              setPeriod(value as FinancialReportPeriod);
              setPage(1);
            }}
            options={financialReportPeriodOptions}
            placement="bottom"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="MRR"
          value={money(report?.kpis.mrr)}
          hint={report ? `${formatMoney(report.kpis.arr)} ARR` : undefined}
          tone="success"
        />
        <StatCard
          label="Collected"
          value={money(report?.kpis.collected)}
          hint="Settled in period"
        />
        <StatCard
          label="Outstanding"
          value={money(report?.kpis.outstanding)}
          hint={
            report
              ? `${report.kpis.pastDueInvoices} past-due invoice${report.kpis.pastDueInvoices === 1 ? "" : "s"}`
              : undefined
          }
          tone="warning"
        />
        <StatCard
          label="Refunds"
          value={money(report?.kpis.refunds)}
          hint="Issued in period"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-5">
        <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)] xl:col-span-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-navy">
                Collections vs outstanding
              </h2>
              <p className="mt-1 text-sm text-muted">
                Cash collected against open invoice balance for the selected
                period.
              </p>
            </div>
            <div className="w-full shrink-0 sm:w-44">
              <CustomSelect
                value={period}
                onChange={(value) => {
                  setPeriod(value as FinancialReportPeriod);
                  setPage(1);
                }}
                options={financialReportPeriodOptions}
                placement="bottom"
              />
            </div>
          </div>
          <div className="mt-4">
            <CollectionsChart key={period} data={report?.trend ?? []} />
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted">
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-primary" />
              Collected
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-warning" />
              Outstanding
            </span>
          </div>
        </article>

        <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)] xl:col-span-2">
          <h2 className="text-base font-semibold text-navy">MRR by plan</h2>
          <p className="mt-1 text-sm text-muted">
            Recurring revenue mix across subscription plans.
          </p>
          {report && report.plans.some((slice) => slice.mrr > 0) ? (
            <PlanChart data={report.plans} />
          ) : (
            <ChartEmpty
              message={
                reportQuery.isPending
                  ? "Loading…"
                  : "No active subscriptions with an amount yet."
              }
            />
          )}
          <ul className="mt-2 space-y-1.5 text-sm">
            {(report?.plans ?? []).map((slice) => (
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
                  {formatMoney(slice.mrr)}
                </span>
              </li>
            ))}
          </ul>
        </article>
      </div>

      <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <h2 className="text-base font-semibold text-navy">Receivables ageing</h2>
        <p className="mt-1 text-sm text-muted">
          Open invoice amounts by days past due.
        </p>
        <div className="mt-4">
          <AgingChart data={report?.aging ?? []} />
        </div>
      </article>

      <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold text-navy">
            Outstanding invoices
          </h2>
          <p className="mt-1 text-sm text-muted">
            Open, past-due, and partially paid platform invoices.
          </p>
        </div>

        <div className="space-y-4 border-b border-border px-5 py-4">
          <div className="flex flex-wrap gap-2">
            {financialReportQuickTabs.map((tab) => {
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
                placeholder="Search invoices, companies, plans…"
                className="h-10 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
              />
            </label>
            <div className="w-full lg:w-52">
              <CustomSelect
                value={aging}
                onChange={(value) => {
                  setAging(value as InvoiceAgingStatus | "all");
                  setPage(1);
                }}
                options={[
                  { value: "all", label: "All ageing" },
                  { value: "Current", label: "Current" },
                  { value: "1–30 days", label: "1–30 days" },
                  { value: "31–60 days", label: "31–60 days" },
                  { value: "61+ days", label: "61+ days" },
                ]}
              />
            </div>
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

        <DataTable
          caption="Invoices"
          rows={paged}
          rowKey={(item) => item.id}
          emptyMessage={
            quickTab === "collected" || quickTab === "refunds"
              ? "Use canned reports below to export collected or refund ledgers."
              : reportQuery.isPending
                ? "Loading invoices…"
                : invoices.length === 0
                  ? "No outstanding invoices."
                  : "No invoices match these filters."
          }
          columns={[
            {
              id: "invoice",
              header: "Invoice",
              cell: (item) => (
                <Link
                  href="/platform-invoices"
                  className="font-semibold whitespace-nowrap text-navy hover:text-primary"
                >
                  {item.invoiceNumber}
                </Link>
              ),
            },
            {
              id: "company",
              header: "Company",
              cell: (item) => (
                <Link
                  href={`/companies/${item.companyId}`}
                  className="flex items-center gap-3 hover:opacity-90"
                >
                  <span
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-xs font-bold text-white"
                    style={{ backgroundColor: item.accent }}
                  >
                    {item.initials}
                  </span>
                  <span className="font-semibold text-navy">
                    {item.companyName}
                  </span>
                </Link>
              ),
            },
            {
              id: "plan",
              header: "Plan",
              className: "text-navy",
              cell: (item) => item.plan ?? "—",
            },
            {
              id: "amount",
              header: "Amount",
              className: "font-semibold whitespace-nowrap text-navy",
              cell: (item) => formatMoney(item.amount),
            },
            {
              id: "status",
              header: "Status",
              cell: (item) => (
                <Pill tone={invoiceStatusTone[item.status]}>
                  {item.status}
                </Pill>
              ),
            },
            {
              id: "ageing",
              header: "Ageing",
              className: "text-navy",
              cell: (item) => item.aging,
            },
            {
              id: "due",
              header: "Due",
              className: "whitespace-nowrap text-navy",
              cell: (item) => item.dueAt,
            },
          ]}
        />

        {paged.length > 0 ? (
          <TablePagination
            page={currentPage}
            pageSize={pageSize}
            totalItems={tableInvoices.length}
            itemLabel="invoices"
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
          />
        ) : null}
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