import {
  demoCompanies,
  type SubscriptionPlan,
  type SubscriptionStatus,
} from "@/lib/demo-companies";
import {
  demoSubscriptionPlans,
  formatPlanPrice,
  type PlanAccent,
} from "@/lib/demo-subscription-plans";

export type BillingCycle = "Monthly" | "Annually";

export type CompanySubscriptionRecord = {
  id: string;
  companyId: string;
  companyName: string;
  companyEmail: string;
  companyInitials: string;
  companyAccent: string;
  plan: string;
  planSlug: string;
  planAccent: PlanAccent;
  status: SubscriptionStatus;
  billingCycle: BillingCycle;
  amount: number;
  currency: "NGN";
  seatsAllowance: number;
  seatsUsed: number;
  startedAt: string;
  startedAtIso: string;
  renewsAt: string;
  renewsAtIso: string;
  lastPaymentAt: string | null;
  autoRenew: boolean;
};

export type SubscriptionQuickTab =
  | "all"
  | "active"
  | "trial"
  | "past_due"
  | "cancelled";

export const subscriptionQuickTabs: {
  id: SubscriptionQuickTab;
  label: string;
}[] = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "trial", label: "Trial" },
  { id: "past_due", label: "Past due" },
  { id: "cancelled", label: "Cancelled" },
];

const planMeta = Object.fromEntries(
  demoSubscriptionPlans.map((plan) => [
    plan.name,
    {
      accent: plan.accent,
      monthlyPrice: plan.monthlyPrice,
      annualPrice: plan.annualPrice,
      employeeAllowance: plan.employeeAllowance,
    },
  ]),
) as Record<
  SubscriptionPlan,
  {
    accent: PlanAccent;
    monthlyPrice: number;
    annualPrice: number;
    employeeAllowance: number;
  }
>;

const billingExtras: Record<
  string,
  {
    billingCycle: BillingCycle;
    startedAtIso: string;
    renewsAtIso: string;
    lastPaymentAt: string | null;
    autoRenew: boolean;
  }
> = {
  c1: {
    billingCycle: "Monthly",
    startedAtIso: "2026-11-12",
    renewsAtIso: "2027-01-12",
    lastPaymentAt: "12 Dec 2026",
    autoRenew: true,
  },
  c2: {
    billingCycle: "Annually",
    startedAtIso: "2026-12-08",
    renewsAtIso: "2027-12-08",
    lastPaymentAt: "08 Dec 2026",
    autoRenew: true,
  },
  c3: {
    billingCycle: "Monthly",
    startedAtIso: "2026-10-02",
    renewsAtIso: "2026-12-02",
    lastPaymentAt: "02 Nov 2026",
    autoRenew: true,
  },
  c4: {
    billingCycle: "Monthly",
    startedAtIso: "2026-10-19",
    renewsAtIso: "2027-01-19",
    autoRenew: true,
    lastPaymentAt: "19 Dec 2026",
  },
  c5: {
    billingCycle: "Annually",
    startedAtIso: "2026-09-03",
    renewsAtIso: "2027-09-03",
    lastPaymentAt: "03 Sep 2026",
    autoRenew: true,
  },
  c6: {
    billingCycle: "Monthly",
    startedAtIso: "2026-12-11",
    renewsAtIso: "2026-12-25",
    lastPaymentAt: null,
    autoRenew: false,
  },
  c7: {
    billingCycle: "Monthly",
    startedAtIso: "2026-11-28",
    renewsAtIso: "2026-12-28",
    lastPaymentAt: "28 Nov 2026",
    autoRenew: true,
  },
  c8: {
    billingCycle: "Monthly",
    startedAtIso: "2026-08-15",
    renewsAtIso: "2026-10-15",
    lastPaymentAt: "15 Sep 2026",
    autoRenew: false,
  },
  c9: {
    billingCycle: "Annually",
    startedAtIso: "2026-10-21",
    renewsAtIso: "2027-10-21",
    lastPaymentAt: "21 Oct 2026",
    autoRenew: true,
  },
  c10: {
    billingCycle: "Monthly",
    startedAtIso: "2026-12-05",
    renewsAtIso: "2026-12-19",
    lastPaymentAt: null,
    autoRenew: false,
  },
  c11: {
    billingCycle: "Monthly",
    startedAtIso: "2026-09-30",
    renewsAtIso: "2026-12-30",
    lastPaymentAt: "30 Nov 2026",
    autoRenew: true,
  },
  c12: {
    billingCycle: "Annually",
    startedAtIso: "2026-07-14",
    renewsAtIso: "2027-07-14",
    lastPaymentAt: "14 Jul 2026",
    autoRenew: true,
  },
};

function formatDisplayDate(iso: string) {
  const date = new Date(`${iso}T12:00:00`);
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function amountFor(
  plan: SubscriptionPlan,
  billingCycle: BillingCycle,
): number {
  const meta = planMeta[plan];
  if (!meta) return 0;
  if (plan === "Enterprise") return 0;
  return billingCycle === "Annually" ? meta.annualPrice : meta.monthlyPrice;
}

export const demoCompanySubscriptions: CompanySubscriptionRecord[] =
  demoCompanies.map((company) => {
    const extras = billingExtras[company.id] ?? {
      billingCycle: "Monthly" as const,
      startedAtIso: company.dateJoinedIso,
      renewsAtIso: company.dateJoinedIso,
      lastPaymentAt: null,
      autoRenew: true,
    };
    const meta = planMeta[company.subscriptionPlan];

    return {
      id: `sub_${company.id}`,
      companyId: company.id,
      companyName: company.name,
      companyEmail: company.email,
      companyInitials: company.initials,
      companyAccent: company.accent,
      plan: company.subscriptionPlan,
      planSlug: company.subscriptionPlan.toLowerCase(),
      planAccent: meta?.accent ?? "sky",
      status: company.subscriptionStatus,
      billingCycle: extras.billingCycle,
      amount: amountFor(company.subscriptionPlan, extras.billingCycle),
      currency: "NGN",
      seatsAllowance: meta?.employeeAllowance ?? 0,
      seatsUsed: Math.min(
        company.employeesManaged,
        meta?.employeeAllowance || company.employeesManaged,
      ),
      startedAt: formatDisplayDate(extras.startedAtIso),
      startedAtIso: extras.startedAtIso,
      renewsAt: formatDisplayDate(extras.renewsAtIso),
      renewsAtIso: extras.renewsAtIso,
      lastPaymentAt: extras.lastPaymentAt,
      autoRenew: extras.autoRenew,
    };
  });

export function formatSubscriptionAmount(
  amount: number,
  billingCycle: BillingCycle,
) {
  if (amount <= 0) return "Custom";
  const suffix = billingCycle === "Annually" ? "/yr" : "/mo";
  return `${formatPlanPrice(amount)} ${suffix}`;
}

export function monthlyEquivalent(
  amount: number,
  billingCycle: BillingCycle,
) {
  if (amount <= 0) return 0;
  return billingCycle === "Annually" ? Math.round(amount / 12) : amount;
}

export const planFilterOptions: SubscriptionPlan[] = [
  "Starter",
  "Growth",
  "Professional",
  "Enterprise",
];

export const statusFilterOptions: SubscriptionStatus[] = [
  "Active",
  "Trial",
  "Past due",
  "Cancelled",
];
