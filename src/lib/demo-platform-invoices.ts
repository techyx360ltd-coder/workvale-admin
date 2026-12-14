import {
  demoCompanies,
  type SubscriptionPlan,
} from "@/lib/demo-companies";
import {
  demoSubscriptionPlans,
  formatPlanPrice,
} from "@/lib/demo-subscription-plans";
import type { BillingCycle } from "@/lib/demo-company-subscriptions";

export type InvoiceStatus =
  | "Paid"
  | "Open"
  | "Overdue"
  | "Draft"
  | "Void";

export type PlatformInvoiceRecord = {
  id: string;
  invoiceNumber: string;
  companyId: string;
  companyName: string;
  companyEmail: string;
  companyInitials: string;
  companyAccent: string;
  plan: string;
  planSlug: string;
  planAccent?: string;
  billingCycle: BillingCycle;
  amount: number;
  currency: "NGN";
  status: InvoiceStatus;
  issuedAt: string;
  issuedAtIso: string;
  dueAt: string;
  dueAtIso: string;
  paidAt: string | null;
  periodLabel: string;
  notes?: string | null;
};

export type InvoiceQuickTab =
  | "all"
  | "paid"
  | "open"
  | "overdue"
  | "draft"
  | "void";

export const invoiceQuickTabs: { id: InvoiceQuickTab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "paid", label: "Paid" },
  { id: "open", label: "Open" },
  { id: "overdue", label: "Overdue" },
  { id: "draft", label: "Draft" },
  { id: "void", label: "Void" },
];

export const invoiceStatusOptions: InvoiceStatus[] = [
  "Paid",
  "Open",
  "Overdue",
  "Draft",
  "Void",
];

export const invoicePlanOptions: SubscriptionPlan[] = [
  "Starter",
  "Growth",
  "Professional",
  "Enterprise",
];

const planPrice = Object.fromEntries(
  demoSubscriptionPlans.map((plan) => [
    plan.name,
    { monthly: plan.monthlyPrice, annual: plan.annualPrice },
  ]),
) as Record<SubscriptionPlan, { monthly: number; annual: number }>;

function formatDisplayDate(iso: string) {
  const date = new Date(`${iso}T12:00:00`);
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function amountFor(plan: SubscriptionPlan, cycle: BillingCycle) {
  const prices = planPrice[plan];
  if (!prices || plan === "Enterprise") return 0;
  return cycle === "Annually" ? prices.annual : prices.monthly;
}

type Seed = {
  companyId: string;
  invoiceNumber: string;
  billingCycle: BillingCycle;
  status: InvoiceStatus;
  issuedAtIso: string;
  dueAtIso: string;
  paidAt: string | null;
  periodLabel: string;
  amountOverride?: number;
};

const seeds: Seed[] = [
  {
    companyId: "c1",
    invoiceNumber: "WV-INV-2026-0041",
    billingCycle: "Monthly",
    status: "Paid",
    issuedAtIso: "2026-12-01",
    dueAtIso: "2026-12-08",
    paidAt: "05 Dec 2026",
    periodLabel: "Dec 2026",
  },
  {
    companyId: "c2",
    invoiceNumber: "WV-INV-2026-0038",
    billingCycle: "Annually",
    status: "Paid",
    issuedAtIso: "2026-12-08",
    dueAtIso: "2026-12-15",
    paidAt: "08 Dec 2026",
    periodLabel: "2026–2027",
  },
  {
    companyId: "c3",
    invoiceNumber: "WV-INV-2026-0032",
    billingCycle: "Monthly",
    status: "Overdue",
    issuedAtIso: "2026-11-02",
    dueAtIso: "2026-11-09",
    paidAt: null,
    periodLabel: "Nov 2026",
  },
  {
    companyId: "c4",
    invoiceNumber: "WV-INV-2026-0044",
    billingCycle: "Monthly",
    status: "Open",
    issuedAtIso: "2026-12-10",
    dueAtIso: "2026-12-17",
    paidAt: null,
    periodLabel: "Dec 2026",
  },
  {
    companyId: "c5",
    invoiceNumber: "WV-INV-2026-0021",
    billingCycle: "Annually",
    status: "Paid",
    issuedAtIso: "2026-09-03",
    dueAtIso: "2026-09-17",
    paidAt: "05 Sep 2026",
    periodLabel: "2026–2027",
    amountOverride: 0,
  },
  {
    companyId: "c6",
    invoiceNumber: "WV-INV-2026-0048",
    billingCycle: "Monthly",
    status: "Draft",
    issuedAtIso: "2026-12-12",
    dueAtIso: "2026-12-26",
    paidAt: null,
    periodLabel: "Trial conversion",
  },
  {
    companyId: "c7",
    invoiceNumber: "WV-INV-2026-0039",
    billingCycle: "Monthly",
    status: "Open",
    issuedAtIso: "2026-11-28",
    dueAtIso: "2026-12-05",
    paidAt: null,
    periodLabel: "Dec 2026",
  },
  {
    companyId: "c8",
    invoiceNumber: "WV-INV-2026-0018",
    billingCycle: "Monthly",
    status: "Void",
    issuedAtIso: "2026-09-15",
    dueAtIso: "2026-09-22",
    paidAt: null,
    periodLabel: "Sep 2026",
  },
  {
    companyId: "c9",
    invoiceNumber: "WV-INV-2026-0029",
    billingCycle: "Annually",
    status: "Paid",
    issuedAtIso: "2026-10-21",
    dueAtIso: "2026-10-28",
    paidAt: "22 Oct 2026",
    periodLabel: "2026–2027",
  },
  {
    companyId: "c10",
    invoiceNumber: "WV-INV-2026-0046",
    billingCycle: "Monthly",
    status: "Draft",
    issuedAtIso: "2026-12-11",
    dueAtIso: "2026-12-25",
    paidAt: null,
    periodLabel: "Trial conversion",
  },
  {
    companyId: "c11",
    invoiceNumber: "WV-INV-2026-0035",
    billingCycle: "Monthly",
    status: "Paid",
    issuedAtIso: "2026-11-30",
    dueAtIso: "2026-12-07",
    paidAt: "01 Dec 2026",
    periodLabel: "Dec 2026",
  },
  {
    companyId: "c12",
    invoiceNumber: "WV-INV-2026-0012",
    billingCycle: "Annually",
    status: "Paid",
    issuedAtIso: "2026-07-14",
    dueAtIso: "2026-07-28",
    paidAt: "16 Jul 2026",
    periodLabel: "2026–2027",
    amountOverride: 0,
  },
  {
    companyId: "c1",
    invoiceNumber: "WV-INV-2026-0024",
    billingCycle: "Monthly",
    status: "Paid",
    issuedAtIso: "2026-11-01",
    dueAtIso: "2026-11-08",
    paidAt: "04 Nov 2026",
    periodLabel: "Nov 2026",
  },
  {
    companyId: "c3",
    invoiceNumber: "WV-INV-2026-0042",
    billingCycle: "Monthly",
    status: "Overdue",
    issuedAtIso: "2026-12-02",
    dueAtIso: "2026-12-09",
    paidAt: null,
    periodLabel: "Dec 2026",
  },
  {
    companyId: "c7",
    invoiceNumber: "WV-INV-2026-0047",
    billingCycle: "Monthly",
    status: "Open",
    issuedAtIso: "2026-12-12",
    dueAtIso: "2026-12-19",
    paidAt: null,
    periodLabel: "Jan 2027",
  },
];

const companyById = Object.fromEntries(
  demoCompanies.map((company) => [company.id, company]),
);

export const demoPlatformInvoices: PlatformInvoiceRecord[] = seeds
  .map((seed, index): PlatformInvoiceRecord | null => {
    const company = companyById[seed.companyId];
    if (!company) return null;

    const amount =
      seed.amountOverride !== undefined
        ? seed.amountOverride
        : amountFor(company.subscriptionPlan, seed.billingCycle);

    return {
      id: `inv_${index + 1}`,
      invoiceNumber: seed.invoiceNumber,
      companyId: company.id,
      companyName: company.name,
      companyEmail: company.email,
      companyInitials: company.initials,
      companyAccent: company.accent,
      plan: company.subscriptionPlan,
      planSlug: company.subscriptionPlan.toLowerCase(),
      billingCycle: seed.billingCycle,
      amount,
      currency: "NGN" as const,
      status: seed.status,
      issuedAt: formatDisplayDate(seed.issuedAtIso),
      issuedAtIso: seed.issuedAtIso,
      dueAt: formatDisplayDate(seed.dueAtIso),
      dueAtIso: seed.dueAtIso,
      paidAt: seed.paidAt,
      periodLabel: seed.periodLabel,
    };
  })
  .filter((item): item is PlatformInvoiceRecord => item !== null)
  .sort((a, b) => b.issuedAtIso.localeCompare(a.issuedAtIso));

export function formatInvoiceAmount(amount: number) {
  if (amount <= 0) return "Custom";
  return formatPlanPrice(amount);
}
