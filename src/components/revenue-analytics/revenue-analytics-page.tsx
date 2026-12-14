"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CustomSelect } from "@/components/ui/custom-select";
import {
  getRevenueAnalytics,
  type ApiOrganisationSubscriptionStatus,
  type ApiRevenueAnalyticsResponse,
  type ApiSubscriptionPlanAccent,
} from "@/lib/api";
import {
  formatRevenue,
  revenuePeriodOptions,
  type CollectionBar,
  type PlanRevenueSlice,
  type RevenuePeriod,
  type RevenueTrendPoint,
  type TopRevenueCompany,
} from "@/lib/demo-revenue-analytics";
import {
  planAccentStyles,
  type PlanAccent,
} from "@/lib/demo-subscription-plans";
import { toast } from "@/lib/toast";

const accentValues = new Set<PlanAccent>([
  "sky",
  "green",
  "teal",
  "navy",
  "amber",
  "rose",
]);

function mapAccent(value: ApiSubscriptionPlanAccent | string | null | undefined): PlanAccent {
  return accentValues.has(value as PlanAccent) ? (value as PlanAccent) : "sky";
}

function mapSubscriptionStatus(
  status: ApiOrganisationSubscriptionStatus | null,
): string {
  if (status === "trial") return "Trial";
  if (status === "past_due" || status === "pending_payment") return "Past due";
  if (status === "cancelled") return "Cancelled";
  if (status === "active") return "Active";
  return status ?? "—";
}

function PlanPill({
  plan,
  accent,
}: {
  plan: string;
  accent?: ApiSubscriptionPlanAccent | null;
}) {
  const styles = planAccentStyles[mapAccent(accent)] ?? planAccentStyles.sky;
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles.badge}`}
    >
      {plan}
    </span>
  );
}

function StatusPill({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Active: "bg-[#e8f9ea] text-primary",
    Trial: "bg-[#e8f4ff] text-[#1769ad]",
    "Past due": "bg-[#fff4e5] text-warning",
    Cancelled: "bg-[#fdecee] text-danger",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        styles[status] ?? "bg-surface text-muted"
      }`}
    >
      {status}
    </span>
  );
}

function RevenueTooltip({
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
          {entry.dataKey === "net"
            ? "Net"
            : entry.dataKey === "refunds"
              ? "Refunds"
              : "Gross"}
          : {formatRevenue(entry.value ?? 0)}
        </p>
      ))}
    </div>
  );
}

function RevenueTrendChart({ data }: { data: RevenueTrendPoint[] }) {
  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 8, right: 8, left: -4, bottom: 0 }}
        >
          <defs>
            <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#08BB1E" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#08BB1E" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="refundFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ff3b30" stopOpacity={0.2} />
              <stop offset="100%" stopColor="#ff3b30" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="#E6E7EE"
          />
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
              value >= 1_000_000
                ? `${(value / 1_000_000).toFixed(1)}m`
                : `${Math.round(value / 1000)}k`
            }
          />
          <Tooltip content={<RevenueTooltip />} />
          <Area
            type="monotone"
            dataKey="net"
            stroke="#08BB1E"
            strokeWidth={2.5}
            fill="url(#revenueFill)"
            name="Net"
          />
          <Area
            type="monotone"
            dataKey="refunds"
            stroke="#ff3b30"
            strokeWidth={1.5}
            fill="url(#refundFill)"
            name="Refunds"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function PlanMixDonut({
  data,
}: {
  data: { name: string; value: number; color: string }[];
}) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const chartData =
    total > 0 ? data : [{ name: "None", value: 1, color: "#E6E7EE" }];

  return (
    <div className="relative mx-auto h-[200px] w-[200px]">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            dataKey="value"
            innerRadius={64}
            outerRadius={88}
            startAngle={90}
            endAngle={-270}
            paddingAngle={2}
            stroke="none"
          >
            {chartData.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-xs text-muted">MRR mix</p>
        <p className="text-lg font-bold text-navy">{formatRevenue(total)}</p>
      </div>
    </div>
  );
}

function mapAnalytics(data: ApiRevenueAnalyticsResponse) {
  const kpis = {
    mrr: data.kpis.mrr,
    arr: data.kpis.arr,
    periodRevenue: data.kpis.periodRevenue,
    periodNet: data.kpis.periodNet,
    periodRefunds: data.kpis.periodRefunds,
    arpu: data.kpis.arpu,
    churnRate: data.kpis.churnRate,
    activeSubscriptions: data.kpis.activeSubscriptions,
    growthLabel: data.kpis.growthLabel,
  };

  const trend: RevenueTrendPoint[] = data.trend.map((point) => ({
    label: point.label,
    revenue: point.revenue,
    refunds: point.refunds,
    net: point.net,
  }));

  const planMix: PlanRevenueSlice[] = data.planMix.map((item) => ({
    name: item.name,
    value: item.value,
    color: item.color,
    subscribers: item.subscribers,
  }));

  const collection: CollectionBar[] = data.collectionMix.map((item) => ({
    name: item.name,
    value: item.value,
    color: item.color,
  }));

  const topCompanies: Array<
    TopRevenueCompany & { planAccent?: ApiSubscriptionPlanAccent | null }
  > = data.topCompanies.map((company) => ({
    id: company.id,
    name: company.name,
    initials: company.initials,
    accent: company.accent || "#051c3d",
    plan: company.plan,
    planAccent: company.planAccent,
    mrr: company.mrr,
    paidVolume: company.paidVolume,
    status: mapSubscriptionStatus(company.status),
  }));

  return { kpis, trend, planMix, collection, topCompanies };
}

export function RevenueAnalyticsPage() {
  const [period, setPeriod] = useState<RevenuePeriod>("30d");
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState<ReturnType<
    typeof mapAnalytics
  > | null>(null);

  const loadAnalytics = useCallback(async (nextPeriod: RevenuePeriod) => {
    setLoading(true);
    try {
      const data = await getRevenueAnalytics(nextPeriod);
      setAnalytics(mapAnalytics(data));
    } catch (error) {
      toast.error(
        "Could not load analytics",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAnalytics(period);
  }, [period, loadAnalytics]);

  const kpis = analytics?.kpis;
  const trend = analytics?.trend ?? [];
  const planMix = analytics?.planMix ?? [];
  const collection = analytics?.collection ?? [];
  const topCompanies = analytics?.topCompanies ?? [];
  const collectionMax = Math.max(
    1,
    ...collection.map((item) => item.value),
  );

  const emptyHint = useMemo(
    () =>
      loading
        ? "Loading…"
        : "No data yet — record subscriptions and payments to populate analytics.",
    [loading],
  );

  return (
    <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
          Revenue Analytics
        </h1>
        <p className="mt-1.5 text-sm text-muted sm:text-base">
          Track Workvale subscription revenue, plan mix, collection health,
          and top contributing companies.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="MRR"
          valueLabel={loading || !kpis ? "—" : formatRevenue(kpis.mrr)}
          hint={loading || !kpis ? emptyHint : kpis.growthLabel}
          hintTone="success"
        />
        <StatCard
          label="ARR"
          valueLabel={loading || !kpis ? "—" : formatRevenue(kpis.arr)}
          hint={
            loading || !kpis
              ? emptyHint
              : `${kpis.activeSubscriptions} active subscriptions`
          }
        />
        <StatCard
          label="Period Net Revenue"
          valueLabel={loading || !kpis ? "—" : formatRevenue(kpis.periodNet)}
          hint={
            loading || !kpis
              ? emptyHint
              : `${formatRevenue(kpis.periodRefunds)} refunded`
          }
          hintTone="info"
        />
        <StatCard
          label="ARPU"
          valueLabel={loading || !kpis ? "—" : formatRevenue(kpis.arpu)}
          hint={
            loading || !kpis
              ? emptyHint
              : `${kpis.churnRate.toFixed(1)}% churn (${period})`
          }
          hintTone="warning"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-navy">
                Revenue over time
              </h2>
              <p className="text-sm text-muted">
                Net revenue and refunds for the selected period.
              </p>
            </div>
            <div className="w-full sm:w-44">
              <CustomSelect
                value={period}
                onChange={(value) => setPeriod(value as RevenuePeriod)}
                options={revenuePeriodOptions.map((option) => ({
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
            <RevenueTrendChart key={period} data={trend} />
          )}
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted">
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-primary" />
              Net revenue
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-danger" />
              Refunds
            </span>
          </div>
        </article>

        <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-navy">
              Revenue by plan
            </h2>
            <p className="text-sm text-muted">
              Monthly recurring contribution by catalog plan.
            </p>
          </div>
          {loading ? (
            <div className="flex h-[200px] items-center justify-center text-sm text-muted">
              Loading mix…
            </div>
          ) : (
            <>
              <PlanMixDonut data={planMix} />
              <ul className="mt-4 space-y-2.5">
                {planMix.map((item) => (
                  <li
                    key={item.name}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="inline-flex items-center gap-2 text-navy">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      {item.name}
                      <span className="text-xs text-muted">
                        ({item.subscribers})
                      </span>
                    </span>
                    <span className="font-semibold text-navy">
                      {formatRevenue(item.value)}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </article>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_1.4fr]">
        <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-navy">
              Collection health
            </h2>
            <p className="text-sm text-muted">
              Payment outcomes from the transactions ledger.
            </p>
          </div>
          {loading ? (
            <div className="py-10 text-center text-sm text-muted">
              Loading collection health…
            </div>
          ) : (
            <div className="space-y-4">
              {collection.map((item) => (
                <div key={item.name}>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="font-medium text-navy">{item.name}</span>
                    <span className="text-muted">{item.value}</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-surface">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${(item.value / collectionMax) * 100}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/payments-transactions"
              className="text-sm font-semibold text-primary hover:underline"
            >
              View payments
            </Link>
            <Link
              href="/platform-invoices"
              className="text-sm font-semibold text-primary hover:underline"
            >
              View invoices
            </Link>
          </div>
        </article>

        <article className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-navy">
                Top revenue companies
              </h2>
              <p className="text-sm text-muted">
                Ranked by estimated MRR contribution.
              </p>
            </div>
            <Link
              href="/company-subscriptions"
              className="text-sm font-semibold text-primary hover:underline"
            >
              View all
            </Link>
          </div>
          {loading ? (
            <div className="px-5 py-10 text-center text-sm text-muted">
              Loading companies…
            </div>
          ) : topCompanies.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-muted">
              No subscribed companies yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-border bg-surface/70 text-xs tracking-wide text-muted uppercase">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Company</th>
                    <th className="px-5 py-3 font-semibold">Plan</th>
                    <th className="px-5 py-3 font-semibold">MRR</th>
                    <th className="px-5 py-3 font-semibold">Paid volume</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {topCompanies.map((company) => (
                    <tr
                      key={company.id}
                      className="border-b border-border last:border-b-0"
                    >
                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <span
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
                            style={{ backgroundColor: company.accent }}
                          >
                            {company.initials}
                          </span>
                          <Link
                            href={`/companies/${company.id}`}
                            className="truncate font-semibold text-navy hover:text-primary"
                          >
                            {company.name}
                          </Link>
                        </div>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <PlanPill
                          plan={company.plan}
                          accent={company.planAccent}
                        />
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap font-semibold text-navy">
                        {formatRevenue(company.mrr)}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap text-muted">
                        {formatRevenue(company.paidVolume)}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <StatusPill status={company.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}

function StatCard({
  label,
  valueLabel,
  hint,
  hintTone = "muted",
}: {
  label: string;
  valueLabel: string;
  hint: string;
  hintTone?: "muted" | "success" | "warning" | "info";
}) {
  const hintClass =
    hintTone === "success"
      ? "text-primary"
      : hintTone === "warning"
        ? "text-warning"
        : hintTone === "info"
          ? "text-[#1769ad]"
          : "text-muted";

  return (
    <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight text-navy">
        {valueLabel}
      </p>
      <p className={`mt-2 text-xs font-medium ${hintClass}`}>{hint}</p>
    </article>
  );
}
