export type PlanStatus = "Active" | "Inactive";

export type BillingCycle = "Monthly" | "Annually";

export type PlanAccent =
  | "sky"
  | "green"
  | "teal"
  | "navy"
  | "amber"
  | "rose";

export type SubscriptionPlanRecord = {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  description: string;
  monthlyPrice: number;
  annualPrice: number;
  currency: "NGN";
  employeeAllowance: number;
  trialDays: number;
  features: string[];
  modules: string[];
  maxApiKeys: number;
  maxWebhooks: number;
  status: PlanStatus;
  isPopular: boolean;
  accent: PlanAccent;
  companiesCount: number;
  sortOrder: number;
  updatedAt: string;
};

export const planAccentStyles: Record<
  PlanAccent,
  {
    card: string;
    border: string;
    stripe: string;
    badge: string;
    meta: string;
    dot: string;
    price: string;
  }
> = {
  sky: {
    card: "bg-gradient-to-br from-[#e8f4ff] via-[#f3f9ff] to-white",
    border: "border-[#8ec5f5]",
    stripe: "bg-[#2f8fdb]",
    badge: "bg-[#2f8fdb] text-white",
    meta: "bg-[#d9ecff]/60",
    dot: "bg-[#2f8fdb]",
    price: "text-[#1769ad]",
  },
  green: {
    card: "bg-gradient-to-br from-[#e6f8ea] via-[#f3fcf5] to-white",
    border: "border-[#7dcca0]",
    stripe: "bg-primary",
    badge: "bg-primary text-white",
    meta: "bg-[#d7f3e0]/70",
    dot: "bg-primary",
    price: "text-[#1f7a45]",
  },
  teal: {
    card: "bg-gradient-to-br from-[#e4f7f4] via-[#f2fbf9] to-white",
    border: "border-[#6fc4b8]",
    stripe: "bg-[#1f9e8f]",
    badge: "bg-[#1f9e8f] text-white",
    meta: "bg-[#d4f1ec]/70",
    dot: "bg-[#1f9e8f]",
    price: "text-[#0f7a6e]",
  },
  navy: {
    card: "bg-gradient-to-br from-[#e8eef8] via-[#f4f7fb] to-white",
    border: "border-[#8aa0c4]",
    stripe: "bg-navy",
    badge: "bg-navy text-white",
    meta: "bg-[#dce5f3]/70",
    dot: "bg-navy",
    price: "text-navy",
  },
  amber: {
    card: "bg-gradient-to-br from-[#fff4df] via-[#fffaf0] to-white",
    border: "border-[#e8c37a]",
    stripe: "bg-[#d4921a]",
    badge: "bg-[#d4921a] text-white",
    meta: "bg-[#fce9c4]/70",
    dot: "bg-[#d4921a]",
    price: "text-[#a66d0d]",
  },
  rose: {
    card: "bg-gradient-to-br from-[#ffe8ee] via-[#fff5f7] to-white",
    border: "border-[#e9a0b0]",
    stripe: "bg-[#c94b6a]",
    badge: "bg-[#c94b6a] text-white",
    meta: "bg-[#fad7e0]/70",
    dot: "bg-[#c94b6a]",
    price: "text-[#a83250]",
  },
};

const accentCycle: PlanAccent[] = [
  "sky",
  "green",
  "teal",
  "navy",
  "amber",
  "rose",
];

export function nextPlanAccent(existingCount: number): PlanAccent {
  return accentCycle[existingCount % accentCycle.length];
}

export type PlanQuickTab = "all" | "active" | "inactive";

export const planQuickTabs: { id: PlanQuickTab; label: string }[] = [
  { id: "all", label: "All Plans" },
  { id: "active", label: "Active" },
  { id: "inactive", label: "Inactive" },
];

export const demoSubscriptionPlans: SubscriptionPlanRecord[] = [
  {
    id: "plan_starter",
    name: "Starter",
    slug: "starter",
    tagline: "For small outsourcing teams",
    description:
      "Essential workforce tools for companies managing a lean contract workforce.",
    monthlyPrice: 45000,
    annualPrice: 450000,
    currency: "NGN",
    employeeAllowance: 50,
    trialDays: 14,
    features: [
      "Up to 50 employees",
      "Employee directory",
      "Basic attendance",
      "Email support",
    ],
    modules: [],
    maxApiKeys: 1,
    maxWebhooks: 1,
    status: "Active",
    isPopular: false,
    accent: "sky",
    companiesCount: 86,
    sortOrder: 1,
    updatedAt: "02 Mar 2026",
  },
  {
    id: "plan_growth",
    name: "Growth",
    slug: "growth",
    tagline: "For scaling staffing operations",
    description:
      "Expanded capacity and operational modules for growing outsourcing companies.",
    monthlyPrice: 120000,
    annualPrice: 1200000,
    currency: "NGN",
    employeeAllowance: 250,
    trialDays: 14,
    features: [
      "Up to 250 employees",
      "Client deployments",
      "Leave & attendance",
      "Priority support",
    ],
    modules: [],
    maxApiKeys: 5,
    maxWebhooks: 5,
    status: "Active",
    isPopular: true,
    accent: "green",
    companiesCount: 112,
    sortOrder: 2,
    updatedAt: "10 Mar 2026",
  },
  {
    id: "plan_professional",
    name: "Professional",
    slug: "professional",
    tagline: "For multi-client operations",
    description:
      "Advanced controls for companies running multiple client sites and dense workforce volumes.",
    monthlyPrice: 280000,
    annualPrice: 2800000,
    currency: "NGN",
    employeeAllowance: 1000,
    trialDays: 30,
    features: [
      "Up to 1,000 employees",
      "Payroll workflows",
      "Client invoicing tools",
      "Role-based access",
      "Dedicated onboarding",
    ],
    modules: [],
    maxApiKeys: 25,
    maxWebhooks: 25,
    status: "Active",
    isPopular: false,
    accent: "teal",
    companiesCount: 41,
    sortOrder: 3,
    updatedAt: "18 Feb 2026",
  },
  {
    id: "plan_enterprise",
    name: "Enterprise",
    slug: "enterprise",
    tagline: "Custom scale & governance",
    description:
      "Tailored limits, compliance, and support for large platform customers.",
    monthlyPrice: 0,
    annualPrice: 0,
    currency: "NGN",
    employeeAllowance: 5000,
    trialDays: 30,
    features: [
      "Custom employee allowance",
      "SLA & account manager",
      "Custom integrations",
      "Advanced audit controls",
      "On-premise options",
    ],
    modules: [],
    maxApiKeys: 0,
    maxWebhooks: 0,
    status: "Active",
    isPopular: false,
    accent: "navy",
    companiesCount: 9,
    sortOrder: 4,
    updatedAt: "01 Mar 2026",
  },
];

export function formatPlanPrice(amount: number, currency: "NGN" = "NGN") {
  if (amount <= 0) return "Custom";
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}
