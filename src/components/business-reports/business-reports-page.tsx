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
import { TablePagination } from "@/components/ui/table-pagination";
import {
  businessReportPeriodOptions,
  businessReportQuickTabs,
  formatReportTimestamp,
  getBusinessReportDemo,
  verificationStyles,
  type BusinessReportPeriod,
  type BusinessReportQuickTab,
  type BusinessTrendPoint,
  type CannedBusinessReport,
  type CompanyBusinessSnapshot,
  type IndustrySlice,
  type VerificationMixStatus,
  type VerificationSlice,
} from "@/lib/demo-business-reports";
import { toast } from "@/lib/toast";

function VerificationPill({ status }: { status: VerificationMixStatus }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${verificationStyles[status]}`}
    >
      {status}
    </span>
  );
}

function AccountPill({
  status,
}: {
  status: CompanyBusinessSnapshot["accountStatus"];
}) {
  const styles: Record<CompanyBusinessSnapshot["accountStatus"], string> = {
    Active: "bg-[#e8f9ea] text-primary",
    Trial: "bg-[#e8f4ff] text-[#1769ad]",
    Suspended: "bg-[#fdecee] text-danger",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function GrowthTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ dataKey?: string; value?: number; color?: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border bg-white px-3 py-2 text-sm shadow-[0_8px_24px_rgba(5,28,61,0.08)]">
      <p className="font-semibold text-navy">{label}</p>
      {payload.map((entry) => (
        <p key={String(entry.dataKey)} style={{ color: entry.color }}>
          {entry.dataKey === "employees" ? "Employees" : "Companies"}:{" "}
          {(entry.value ?? 0).toLocaleString()}
        </p>
      ))}
    </div>
  );
}

function GrowthChart({ data }: { data: BusinessTrendPoint[] }) {
  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -4, bottom: 0 }}>
          <defs>
            <linearGradient id="companiesFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#08BB1E" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#08BB1E" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="employeesFill" x1="0" y1="0" x2="0" y2="1">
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
          <Tooltip content={<GrowthTooltip />} />
          <Area
            type="monotone"
            dataKey="companies"
            stroke="#08BB1E"
            fill="url(#companiesFill)"
            strokeWidth={2}
          />
          <Area
            type="monotone"
            dataKey="employees"
            stroke="#1769ad"
            fill="url(#employeesFill)"
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function IndustryChart({ data }: { data: IndustrySlice[] }) {
  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E6E7EE" />
          <XAxis
            dataKey="industry"
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#59697F", fontSize: 12 }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#59697F", fontSize: 12 }}
          />
          <Tooltip
            cursor={{ fill: "rgba(5,28,61,0.04)" }}
            contentStyle={{
              borderRadius: 12,
              border: "1px solid #E6E7EE",
            }}
          />
          <Bar dataKey="companies" fill="#08BB1E" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function VerificationChart({ data }: { data: VerificationSlice[] }) {
  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="status"
            innerRadius={58}
            outerRadius={86}
            paddingAngle={3}
          >
            {data.map((slice) => (
              <Cell key={slice.status} fill={slice.color} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              borderRadius: 12,
              border: "1px solid #E6E7EE",
            }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BusinessReportsPage() {
  const [period, setPeriod] = useState<BusinessReportPeriod>("30d");
  const [quickTab, setQuickTab] = useState<BusinessReportQuickTab>("all");
  const [search, setSearch] = useState("");
  const [verification, setVerification] = useState<
    VerificationMixStatus | "all"
  >("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);

  const demo = useMemo(() => getBusinessReportDemo(period), [period]);

  const filteredCompanies = useMemo(() => {
    const q = search.trim().toLowerCase();
    return demo.companies.filter((item) => {
      if (verification !== "all" && item.verification !== verification) {
        return false;
      }
      if (quickTab === "verification" && item.verification === "Verified") {
        return false;
      }
      if (quickTab === "workforce" && item.employees < 100) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.industry.toLowerCase().includes(q) ||
        item.plan.toLowerCase().includes(q)
      );
    });
  }, [demo.companies, search, verification, quickTab]);

  const hasActiveFilters =
    Boolean(search.trim()) || verification !== "all" || quickTab !== "all";

  const totalPages = Math.max(1, Math.ceil(filteredCompanies.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredCompanies.slice(start, start + pageSize);
  }, [filteredCompanies, currentPage, pageSize]);

  const canned = useMemo(() => {
    if (quickTab === "all") return demo.canned;
    const map: Record<Exclude<BusinessReportQuickTab, "all">, CannedBusinessReport["category"]> =
      {
        growth: "Growth",
        verification: "Verification",
        workforce: "Workforce",
      };
    return demo.canned.filter((item) => item.category === map[quickTab]);
  }, [demo.canned, quickTab]);

  function clearFilters() {
    setSearch("");
    setVerification("all");
    setQuickTab("all");
    setPage(1);
  }

  function generateReport(
    report: CannedBusinessReport,
    format: "CSV" | "PDF",
  ) {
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
            Business Reports
          </h1>
          <p className="mt-1.5 text-sm text-muted sm:text-base">
            Track company growth, verification, and workforce across WorkVale
            tenants. Financials live under Financial Reports.
          </p>
        </div>
        <div className="w-full sm:w-48">
          <CustomSelect
            value={period}
            onChange={(value) => {
              setPeriod(value as BusinessReportPeriod);
              setPage(1);
            }}
            options={businessReportPeriodOptions}
            placement="bottom"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Companies"
          value={demo.kpis.companies}
          hint={`+${demo.kpis.newThisPeriod} in period`}
          hintTone="success"
        />
        <StatCard
          label="Verified"
          value={demo.kpis.verified}
          hint={`${demo.kpis.pendingVerification} pending review`}
        />
        <StatCard
          label="Active tenants"
          value={demo.kpis.activeCompanies}
          hint="Not suspended or draft"
        />
        <StatCard
          label="Employees"
          value={demo.kpis.employees}
          hint="Workforce records across companies"
          hintTone="info"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-5">
        <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)] xl:col-span-3">
          <h2 className="text-base font-semibold text-navy">
            Companies and workforce
          </h2>
          <p className="mt-1 text-sm text-muted">
            Cumulative tenant count and employee records for the selected
            period.
          </p>
          <div className="mt-4">
            <GrowthChart key={period} data={demo.trend} />
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted">
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-primary" />
              Companies
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#1769ad]" />
              Employees
            </span>
          </div>
        </article>

        <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)] xl:col-span-2">
          <h2 className="text-base font-semibold text-navy">Verification mix</h2>
          <p className="mt-1 text-sm text-muted">
            Current KYB status across the company catalog.
          </p>
          <VerificationChart data={demo.verification} />
          <ul className="mt-2 space-y-1.5 text-sm">
            {demo.verification.map((slice) => (
              <li
                key={slice.status}
                className="flex items-center justify-between gap-2"
              >
                <span className="inline-flex items-center gap-2 text-muted">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: slice.color }}
                  />
                  {slice.status}
                </span>
                <span className="font-semibold text-navy">{slice.value}</span>
              </li>
            ))}
          </ul>
        </article>
      </div>

      <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <h2 className="text-base font-semibold text-navy">Industry mix</h2>
        <p className="mt-1 text-sm text-muted">
          Companies grouped by business category.
        </p>
        <div className="mt-4">
          <IndustryChart data={demo.industries} />
        </div>
      </article>

      <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold text-navy">
            Company snapshots
          </h2>
          <p className="mt-1 text-sm text-muted">
            Operational footprint for each tenant — not billing.
          </p>
        </div>

        <div className="space-y-4 border-b border-border px-5 py-4">
          <div className="flex flex-wrap gap-2">
            {businessReportQuickTabs.map((tab) => {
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
                placeholder="Search companies, industries, plans…"
                className="h-10 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
              />
            </label>
            <div className="w-full lg:w-52">
              <CustomSelect
                value={verification}
                onChange={(value) => {
                  setVerification(value as VerificationMixStatus | "all");
                  setPage(1);
                }}
                options={[
                  { value: "all", label: "All verification" },
                  { value: "Verified", label: "Verified" },
                  { value: "Pending review", label: "Pending review" },
                  { value: "Rejected", label: "Rejected" },
                  { value: "Unverified", label: "Unverified" },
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

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-surface text-xs font-semibold tracking-wide text-muted uppercase">
              <tr>
                <th className="px-5 py-3">Company</th>
                <th className="px-5 py-3">Industry</th>
                <th className="px-5 py-3">Plan</th>
                <th className="px-5 py-3">Employees</th>
                <th className="px-5 py-3">Clients</th>
                <th className="px-5 py-3">Verification</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {paged.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-16 text-center text-sm text-muted"
                  >
                    No companies match these filters.
                  </td>
                </tr>
              ) : (
                paged.map((item) => (
                  <tr key={item.id} className="border-t border-border">
                    <td className="px-5 py-4">
                      <Link
                        href={`/companies/${item.id}`}
                        className="flex items-center gap-3 hover:opacity-90"
                      >
                        <span
                          className="flex h-9 w-9 items-center justify-center rounded-xl text-xs font-bold text-white"
                          style={{ backgroundColor: item.accent }}
                        >
                          {item.initials}
                        </span>
                        <div>
                          <p className="font-semibold text-navy">{item.name}</p>
                          <p className="text-xs text-muted">
                            Joined {item.joinedAt}
                          </p>
                        </div>
                      </Link>
                    </td>
                    <td className="px-5 py-4 text-navy">{item.industry}</td>
                    <td className="px-5 py-4 text-navy">{item.plan}</td>
                    <td className="px-5 py-4 font-semibold text-navy">
                      {item.employees.toLocaleString()}
                    </td>
                    <td className="px-5 py-4 text-navy">{item.clients}</td>
                    <td className="px-5 py-4">
                      <VerificationPill status={item.verification} />
                    </td>
                    <td className="px-5 py-4">
                      <AccountPill status={item.accountStatus} />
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
            totalItems={filteredCompanies.length}
            itemLabel="companies"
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
  value: number;
  hint: string;
  hintTone?: "muted" | "success" | "info";
}) {
  const hintClass =
    hintTone === "success"
      ? "text-primary"
      : hintTone === "info"
        ? "text-[#1769ad]"
        : "text-muted";

  return (
    <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight text-navy">
        {value.toLocaleString()}
      </p>
      <p className={`mt-2 text-xs font-medium ${hintClass}`}>{hint}</p>
    </article>
  );
}