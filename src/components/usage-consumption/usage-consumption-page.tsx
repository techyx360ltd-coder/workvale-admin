"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { CloseIcon } from "@/components/icons";
import { CustomSelect } from "@/components/ui/custom-select";
import { TablePagination } from "@/components/ui/table-pagination";
import {
  getUsageConsumption,
  type ApiUsageConsumptionResponse,
} from "@/lib/api";
import {
  formatStorage,
  formatUsageCount,
  usagePercent,
  usagePeriodOptions,
  usageQuickTabs,
  type CompanyUsageRecord,
  type UsageHealth,
  type UsagePeriod,
  type UsageQuickTab,
  type UsageTrendPoint,
} from "@/lib/demo-usage-consumption";
import { toast } from "@/lib/toast";

function mapCompany(
  item: ApiUsageConsumptionResponse["companies"][number],
): CompanyUsageRecord {
  return {
    id: item.id,
    companyId: item.companyId,
    companyName: item.companyName,
    initials: item.initials,
    accent: item.accent || "#051c3d",
    plan: item.plan,
    seatsUsed: item.seatsUsed,
    seatsAllowance: item.seatsAllowance,
    storageUsedMb: item.storageUsedMb,
    storageAllowanceMb: item.storageAllowanceMb,
    apiCalls: item.apiCalls,
    apiAllowance: item.apiAllowance,
    aiCreditsUsed: item.aiCreditsUsed,
    aiCreditsAllowance: item.aiCreditsAllowance,
    health: item.health,
  };
}

function HealthPill({ health }: { health: UsageHealth }) {
  const styles: Record<UsageHealth, string> = {
    Healthy: "bg-[#e8f9ea] text-primary",
    "Near limit": "bg-[#fff4e5] text-warning",
    "Over limit": "bg-[#fdecee] text-danger",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[health]}`}
    >
      {health}
    </span>
  );
}

function UsageBar({
  used,
  allowance,
  formatValue = formatUsageCount,
}: {
  used: number;
  allowance: number;
  formatValue?: (value: number) => string;
}) {
  const percent = usagePercent(used, allowance);
  const width = Math.min(percent, 100);
  const tone =
    percent > 100 ? "bg-danger" : percent >= 85 ? "bg-warning" : "bg-primary";

  return (
    <div className="min-w-[140px]">
      <p className="whitespace-nowrap text-sm font-semibold text-navy">
        {formatValue(used)}
        <span className="font-medium text-muted">
          {" "}
          / {formatValue(allowance)}
        </span>
      </p>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface">
        <div
          className={`h-full rounded-full ${tone}`}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}

function UsageTooltip({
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
          {entry.dataKey === "seats" ? "Seats" : "API calls"}:{" "}
          {formatUsageCount(entry.value ?? 0)}
        </p>
      ))}
    </div>
  );
}

function UsageTrendChart({ data }: { data: UsageTrendPoint[] }) {
  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -4, bottom: 0 }}>
          <defs>
            <linearGradient id="seatsFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#08BB1E" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#08BB1E" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="apiFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2f8fdb" stopOpacity={0.25} />
              <stop offset="100%" stopColor="#2f8fdb" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E6E7EE" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#8C8EA4", fontSize: 12 }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#8C8EA4", fontSize: 12 }}
            tickFormatter={(value: number) =>
              value >= 1000 ? `${Math.round(value / 1000)}k` : String(value)
            }
          />
          <Tooltip content={<UsageTooltip />} />
          <Area
            type="monotone"
            dataKey="seats"
            stroke="#08BB1E"
            strokeWidth={2.5}
            fill="url(#seatsFill)"
          />
          <Area
            type="monotone"
            dataKey="apiCalls"
            stroke="#2f8fdb"
            strokeWidth={1.5}
            fill="url(#apiFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function UsageConsumptionPage() {
  const [items, setItems] = useState<CompanyUsageRecord[]>([]);
  const [trend, setTrend] = useState<UsageTrendPoint[]>([]);
  const [stats, setStats] = useState({
    companies: 0,
    seatsUsed: 0,
    seatsAllowance: 0,
    apiCalls: 0,
    nearLimit: 0,
    overLimit: 0,
  });
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<UsagePeriod>("30d");
  const [search, setSearch] = useState("");
  const [quickTab, setQuickTab] = useState<UsageQuickTab>("all");
  const [plan, setPlan] = useState("all");
  const [health, setHealth] = useState<UsageHealth | "all">("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [detailTarget, setDetailTarget] = useState<CompanyUsageRecord | null>(
    null,
  );

  const loadUsage = useCallback(async (nextPeriod: UsagePeriod) => {
    setLoading(true);
    try {
      const data = await getUsageConsumption(nextPeriod);
      setItems(data.companies.map(mapCompany));
      setTrend(data.trend);
      setStats(data.kpis);
    } catch (error) {
      toast.error(
        "Could not load usage",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsage(period);
  }, [period, loadUsage]);

  const planOptions = useMemo(() => {
    return [...new Set(items.map((item) => item.plan).filter(Boolean))].sort();
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (quickTab === "healthy" && item.health !== "Healthy") return false;
      if (quickTab === "near" && item.health !== "Near limit") return false;
      if (quickTab === "over" && item.health !== "Over limit") return false;
      if (plan !== "all" && item.plan !== plan) return false;
      if (health !== "all" && item.health !== health) return false;
      if (!q) return true;
      return (
        item.companyName.toLowerCase().includes(q) ||
        item.plan.toLowerCase().includes(q)
      );
    });
  }, [items, search, quickTab, plan, health]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    quickTab !== "all" ||
    plan !== "all" ||
    health !== "all";

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [search, quickTab, plan, health, pageSize]);

  function clearFilters() {
    setSearch("");
    setQuickTab("all");
    setPlan("all");
    setHealth("all");
    setPage(1);
  }

  return (
    <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
          Usage & Consumption
        </h1>
        <p className="mt-1.5 text-sm text-muted sm:text-base">
          Monitor employee seats, storage, API calls, and AI credits against
          each company plan allowance.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Seats in use"
          value={loading ? "—" : formatUsageCount(stats.seatsUsed)}
          hint={
            loading
              ? "Loading…"
              : `${formatUsageCount(stats.seatsAllowance)} allowance across companies`
          }
        />
        <StatCard
          label="Companies tracked"
          value={loading ? "—" : formatUsageCount(stats.companies)}
          hint="Active subscriptions with usage"
        />
        <StatCard
          label="Near limit"
          value={loading ? "—" : formatUsageCount(stats.nearLimit)}
          hint="At least one resource at 85%+"
          hintTone="warning"
        />
        <StatCard
          label="Over limit"
          value={loading ? "—" : formatUsageCount(stats.overLimit)}
          hint="Allowance exceeded"
          hintTone="danger"
        />
      </div>

      <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-navy">
              Consumption over time
            </h2>
            <p className="text-sm text-muted">
              Platform seat count and API call volume for the selected period.
            </p>
          </div>
          <div className="w-full sm:w-44">
            <CustomSelect
              value={period}
              onChange={(value) => setPeriod(value as UsagePeriod)}
              options={usagePeriodOptions.map((option) => ({
                value: option.value,
                label: option.label,
              }))}
              placement="bottom"
            />
          </div>
        </div>
        {loading ? (
          <div className="flex h-[280px] items-center justify-center text-sm text-muted">
            Loading chart…
          </div>
        ) : (
          <UsageTrendChart key={period} data={trend} />
        )}
        <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted">
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-primary" />
            Seats
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#2f8fdb]" />
            API calls
          </span>
        </div>
      </article>

      <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold text-navy">Company usage</h2>
          <p className="mt-1 text-sm text-muted">
            Current consumption versus plan allowances.
          </p>
        </div>

        <div className="space-y-4 border-b border-border px-5 py-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
            <label className="relative min-w-0 flex-1">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by company or plan..."
                className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
              />
            </label>
            <div className="flex min-w-0 flex-wrap items-center gap-2 xl:justify-end">
              {usageQuickTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setQuickTab(tab.id)}
                  className={`rounded-full px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition ${
                    quickTab === tab.id
                      ? "bg-navy text-white"
                      : "bg-surface text-muted hover:text-navy"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-sm font-semibold text-primary hover:underline"
                >
                  Clear filters
                </button>
              ) : null}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:max-w-xl">
            <CustomSelect
              label="Plan"
              value={plan}
              onChange={setPlan}
              options={[
                { value: "all", label: "All plans" },
                ...planOptions.map((option) => ({
                  value: option,
                  label: option,
                })),
              ]}
            />
            <CustomSelect
              label="Health"
              value={health}
              onChange={(value) => setHealth(value as UsageHealth | "all")}
              options={[
                { value: "all", label: "All health" },
                { value: "Healthy", label: "Healthy" },
                { value: "Near limit", label: "Near limit" },
                { value: "Over limit", label: "Over limit" },
              ]}
            />
          </div>
        </div>

        {loading ? (
          <div className="px-6 py-16 text-center text-sm text-muted">
            Loading company usage…
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-16 text-center text-sm text-muted">
            {items.length === 0
              ? "No subscribed companies to track yet."
              : "No companies match these filters."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-border bg-surface/70 text-xs tracking-wide text-muted uppercase">
                <tr>
                  <th className="px-5 py-3 font-semibold">Company</th>
                  <th className="px-5 py-3 font-semibold">Plan</th>
                  <th className="px-5 py-3 font-semibold">Seats</th>
                  <th className="px-5 py-3 font-semibold">Storage</th>
                  <th className="px-5 py-3 font-semibold">API calls</th>
                  <th className="px-5 py-3 font-semibold">Health</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((item) => (
                  <tr
                    key={item.id}
                    className="cursor-pointer border-b border-border last:border-b-0 hover:bg-surface/50"
                    onClick={() => setDetailTarget(item)}
                  >
                    <td className="px-5 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <span
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
                          style={{ backgroundColor: item.accent }}
                        >
                          {item.initials}
                        </span>
                        <Link
                          href={`/companies/${item.companyId}`}
                          onClick={(event) => event.stopPropagation()}
                          className="truncate font-semibold text-navy hover:text-primary"
                        >
                          {item.companyName}
                        </Link>
                      </div>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap text-muted">
                      {item.plan}
                    </td>
                    <td className="px-5 py-4">
                      <UsageBar
                        used={item.seatsUsed}
                        allowance={item.seatsAllowance}
                      />
                    </td>
                    <td className="px-5 py-4">
                      <UsageBar
                        used={item.storageUsedMb}
                        allowance={item.storageAllowanceMb}
                        formatValue={formatStorage}
                      />
                    </td>
                    <td className="px-5 py-4">
                      <UsageBar
                        used={item.apiCalls}
                        allowance={item.apiAllowance}
                      />
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <HealthPill health={item.health} />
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
          itemLabel="companies"
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </section>

      {detailTarget ? (
        <Modal
          title={detailTarget.companyName}
          onClose={() => setDetailTarget(null)}
        >
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <HealthPill health={detailTarget.health} />
              <span className="text-sm text-muted">{detailTarget.plan} plan</span>
            </div>
            <div className="space-y-4">
              <UsageDetail
                label="Employee seats"
                used={detailTarget.seatsUsed}
                allowance={detailTarget.seatsAllowance}
              />
              <UsageDetail
                label="Storage"
                used={detailTarget.storageUsedMb}
                allowance={detailTarget.storageAllowanceMb}
                formatValue={formatStorage}
              />
              <UsageDetail
                label="API calls"
                used={detailTarget.apiCalls}
                allowance={detailTarget.apiAllowance}
              />
              <UsageDetail
                label="AI credits"
                used={detailTarget.aiCreditsUsed}
                allowance={detailTarget.aiCreditsAllowance}
              />
            </div>
            <div className="flex justify-end">
              <Link
                href={`/companies/${detailTarget.companyId}`}
                className="text-sm font-semibold text-primary hover:underline"
              >
                View company
              </Link>
            </div>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

function UsageDetail({
  label,
  used,
  allowance,
  formatValue = formatUsageCount,
}: {
  label: string;
  used: number;
  allowance: number;
  formatValue?: (value: number) => string;
}) {
  const percent = usagePercent(used, allowance);
  const width = Math.min(percent, 100);
  const tone =
    percent > 100 ? "bg-danger" : percent >= 85 ? "bg-warning" : "bg-primary";

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
        <span className="font-medium text-navy">{label}</span>
        <span className="whitespace-nowrap text-muted">
          {formatValue(used)} / {formatValue(allowance)} · {percent}%
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-surface">
        <div
          className={`h-full rounded-full ${tone}`}
          style={{ width: `${width}%` }}
        />
      </div>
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
  hintTone?: "muted" | "warning" | "danger";
}) {
  const hintClass =
    hintTone === "warning"
      ? "text-warning"
      : hintTone === "danger"
        ? "text-danger"
        : "text-muted";

  return (
    <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight text-navy">{value}</p>
      <p className={`mt-2 text-xs font-medium ${hintClass}`}>{hint}</p>
    </article>
  );
}

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy/40 p-4 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-[0_24px_60px_rgba(5,28,61,0.18)]"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <h3 className="text-lg font-semibold text-navy">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-primary transition hover:bg-primary/10"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
