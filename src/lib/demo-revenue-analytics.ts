import { demoCompanies } from "@/lib/demo-companies";
import { demoPaymentTransactions } from "@/lib/demo-payments-transactions";
import { monthlyEquivalent } from "@/lib/demo-company-subscriptions";
import { demoCompanySubscriptions } from "@/lib/demo-company-subscriptions";

export type RevenuePeriod = "7d" | "30d" | "90d" | "12m";

export const revenuePeriodOptions: {
  value: RevenuePeriod;
  label: string;
}[] = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "12m", label: "Last 12 months" },
];

export type RevenueTrendPoint = {
  label: string;
  revenue: number;
  refunds: number;
  net: number;
};

export type PlanRevenueSlice = {
  name: string;
  value: number;
  color: string;
  subscribers: number;
};

export type CollectionBar = {
  name: string;
  value: number;
  color: string;
};

export type TopRevenueCompany = {
  id: string;
  name: string;
  initials: string;
  accent: string;
  plan: string;
  mrr: number;
  paidVolume: number;
  status: string;
};

const planColors: Record<string, string> = {
  Starter: "#2f8fdb",
  Growth: "#08bb1e",
  Professional: "#1f9e8f",
  Enterprise: "#051c3d",
};

const trendByPeriod: Record<RevenuePeriod, RevenueTrendPoint[]> = {
  "7d": [
    { label: "Mon", revenue: 320000, refunds: 0, net: 320000 },
    { label: "Tue", revenue: 185000, refunds: 45000, net: 140000 },
    { label: "Wed", revenue: 410000, refunds: 0, net: 410000 },
    { label: "Thu", revenue: 275000, refunds: 0, net: 275000 },
    { label: "Fri", revenue: 520000, refunds: 120000, net: 400000 },
    { label: "Sat", revenue: 90000, refunds: 0, net: 90000 },
    { label: "Sun", revenue: 150000, refunds: 0, net: 150000 },
  ],
  "30d": [
    { label: "W1", revenue: 1480000, refunds: 120000, net: 1360000 },
    { label: "W2", revenue: 1620000, refunds: 45000, net: 1575000 },
    { label: "W3", revenue: 1390000, refunds: 0, net: 1390000 },
    { label: "W4", revenue: 1810000, refunds: 85000, net: 1725000 },
  ],
  "90d": [
    { label: "Oct", revenue: 5200000, refunds: 220000, net: 4980000 },
    { label: "Nov", revenue: 6100000, refunds: 180000, net: 5920000 },
    { label: "Dec", revenue: 6300000, refunds: 250000, net: 6050000 },
  ],
  "12m": [
    { label: "Jan", revenue: 3200000, refunds: 90000, net: 3110000 },
    { label: "Feb", revenue: 3450000, refunds: 110000, net: 3340000 },
    { label: "Mar", revenue: 3800000, refunds: 140000, net: 3660000 },
    { label: "Apr", revenue: 4100000, refunds: 95000, net: 4005000 },
    { label: "May", revenue: 4350000, refunds: 160000, net: 4190000 },
    { label: "Jun", revenue: 4700000, refunds: 120000, net: 4580000 },
    { label: "Jul", revenue: 5100000, refunds: 200000, net: 4900000 },
    { label: "Aug", revenue: 4900000, refunds: 175000, net: 4725000 },
    { label: "Sep", revenue: 5400000, refunds: 210000, net: 5190000 },
    { label: "Oct", revenue: 5200000, refunds: 220000, net: 4980000 },
    { label: "Nov", revenue: 6100000, refunds: 180000, net: 5920000 },
    { label: "Dec", revenue: 6300000, refunds: 250000, net: 6050000 },
  ],
};

export function getRevenueTrend(period: RevenuePeriod) {
  return trendByPeriod[period];
}

export function getRevenueKpis(period: RevenuePeriod) {
  const trend = getRevenueTrend(period);
  const periodRevenue = trend.reduce((sum, point) => sum + point.revenue, 0);
  const periodRefunds = trend.reduce((sum, point) => sum + point.refunds, 0);
  const periodNet = periodRevenue - periodRefunds;

  const activeSubs = demoCompanySubscriptions.filter(
    (sub) => sub.status === "Active" || sub.status === "Trial",
  );
  const mrr = activeSubs.reduce(
    (sum, sub) => sum + monthlyEquivalent(sub.amount, sub.billingCycle),
    0,
  );
  const payingCompanies = activeSubs.filter((sub) => sub.amount > 0).length;
  const arpu = payingCompanies > 0 ? Math.round(mrr / payingCompanies) : 0;
  const churnRate =
    period === "7d" ? 1.2 : period === "30d" ? 2.4 : period === "90d" ? 4.1 : 6.8;

  return {
    mrr,
    arr: mrr * 12,
    periodRevenue,
    periodNet,
    periodRefunds,
    arpu,
    churnRate,
    activeSubscriptions: activeSubs.length,
    growthLabel:
      period === "7d"
        ? "↑ 8.4% vs prior week"
        : period === "30d"
          ? "↑ 12.1% vs prior month"
          : period === "90d"
            ? "↑ 9.6% vs prior quarter"
            : "↑ 34.2% YoY",
  };
}

export function getPlanRevenueMix(): PlanRevenueSlice[] {
  const groups = new Map<string, { value: number; subscribers: number }>();

  for (const sub of demoCompanySubscriptions) {
    if (sub.status === "Cancelled") continue;
    const mrr = monthlyEquivalent(sub.amount, sub.billingCycle);
    const current = groups.get(sub.plan) ?? { value: 0, subscribers: 0 };
    groups.set(sub.plan, {
      value: current.value + mrr,
      subscribers: current.subscribers + 1,
    });
  }

  return ["Starter", "Growth", "Professional", "Enterprise"].map((name) => {
    const entry = groups.get(name) ?? { value: 0, subscribers: 0 };
    return {
      name,
      value: entry.value,
      subscribers: entry.subscribers,
      color: planColors[name] ?? "#8c8ea4",
    };
  });
}

export function getCollectionMix(): CollectionBar[] {
  const counts: Record<string, number> = {
    Successful: 0,
    Pending: 0,
    Failed: 0,
    Refunded: 0,
  };

  for (const txn of demoPaymentTransactions) {
    counts[txn.status] = (counts[txn.status] ?? 0) + 1;
  }

  return [
    { name: "Successful", value: counts.Successful, color: "#08bb1e" },
    { name: "Pending", value: counts.Pending, color: "#ff9500" },
    { name: "Failed", value: counts.Failed, color: "#ff3b30" },
    { name: "Refunded", value: counts.Refunded, color: "#8c8ea4" },
  ];
}

export function getTopRevenueCompanies(): TopRevenueCompany[] {
  const paidByCompany = new Map<string, number>();
  for (const txn of demoPaymentTransactions) {
    if (txn.status !== "Successful") continue;
    paidByCompany.set(
      txn.companyId,
      (paidByCompany.get(txn.companyId) ?? 0) + txn.amount,
    );
  }

  return demoCompanySubscriptions
    .map((sub): TopRevenueCompany | null => {
      const company = demoCompanies.find((c) => c.id === sub.companyId);
      if (!company) return null;
      return {
        id: company.id,
        name: company.name,
        initials: company.initials,
        accent: company.accent,
        plan: sub.plan,
        mrr: monthlyEquivalent(sub.amount, sub.billingCycle),
        paidVolume: paidByCompany.get(company.id) ?? 0,
        status: sub.status,
      };
    })
    .filter((item): item is TopRevenueCompany => item !== null)
    .sort((a, b) => b.mrr - a.mrr || b.paidVolume - a.paidVolume)
    .slice(0, 5);
}

export function formatRevenue(amount: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0);
}
