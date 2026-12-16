export type BusinessReportPeriod = "7d" | "30d" | "90d" | "12m";

export type VerificationMixStatus =
  | "Verified"
  | "Pending review"
  | "Rejected"
  | "Unverified";

export type BusinessReportQuickTab =
  | "all"
  | "growth"
  | "verification"
  | "workforce";

export type CompanyBusinessSnapshot = {
  id: string;
  name: string;
  initials: string;
  accent: string;
  industry: string;
  plan: string;
  employees: number;
  clients: number;
  verification: VerificationMixStatus;
  accountStatus: "Active" | "Trial" | "Suspended";
  joinedAt: string;
};

export type BusinessTrendPoint = {
  label: string;
  companies: number;
  employees: number;
};

export type VerificationSlice = {
  status: VerificationMixStatus;
  value: number;
  color: string;
};

export type IndustrySlice = {
  industry: string;
  companies: number;
  employees: number;
};

export type CannedBusinessReport = {
  id: string;
  name: string;
  description: string;
  category: "Growth" | "Verification" | "Workforce";
  formats: Array<"CSV" | "PDF">;
  lastGeneratedAt: string | null;
};

export const businessReportPeriodOptions: {
  value: BusinessReportPeriod;
  label: string;
}[] = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "12m", label: "Last 12 months" },
];

export const businessReportQuickTabs: {
  value: BusinessReportQuickTab;
  label: string;
}[] = [
  { value: "all", label: "Overview" },
  { value: "growth", label: "Company growth" },
  { value: "verification", label: "Verification" },
  { value: "workforce", label: "Workforce" },
];

export const verificationStyles: Record<VerificationMixStatus, string> = {
  Verified: "bg-[#e8f9ea] text-primary",
  "Pending review": "bg-[#fff4e5] text-warning",
  Rejected: "bg-[#fdecee] text-danger",
  Unverified: "bg-surface text-muted",
};

export function formatReportTimestamp(iso: string | null) {
  if (!iso) return "Never";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getBusinessReportDemo(period: BusinessReportPeriod) {
  const kpis = {
    companies: period === "7d" ? 42 : period === "30d" ? 48 : period === "90d" ? 54 : 61,
    newThisPeriod: period === "7d" ? 3 : period === "30d" ? 8 : period === "90d" ? 14 : 22,
    verified: period === "7d" ? 31 : period === "30d" ? 34 : period === "90d" ? 38 : 44,
    pendingVerification: 6,
    employees: period === "7d" ? 1840 : period === "30d" ? 1962 : period === "90d" ? 2140 : 2488,
    activeCompanies: period === "7d" ? 36 : period === "30d" ? 40 : period === "90d" ? 45 : 51,
  };

  const trend: BusinessTrendPoint[] =
    period === "7d"
      ? [
          { label: "Mon", companies: 40, employees: 1790 },
          { label: "Tue", companies: 40, employees: 1802 },
          { label: "Wed", companies: 41, employees: 1811 },
          { label: "Thu", companies: 41, employees: 1824 },
          { label: "Fri", companies: 42, employees: 1836 },
          { label: "Sat", companies: 42, employees: 1838 },
          { label: "Sun", companies: 42, employees: 1840 },
        ]
      : period === "12m"
        ? [
            { label: "Jan", companies: 28, employees: 1180 },
            { label: "Feb", companies: 31, employees: 1290 },
            { label: "Mar", companies: 34, employees: 1410 },
            { label: "Apr", companies: 37, employees: 1522 },
            { label: "May", companies: 40, employees: 1640 },
            { label: "Jun", companies: 43, employees: 1768 },
            { label: "Jul", companies: 46, employees: 1884 },
            { label: "Aug", companies: 49, employees: 1990 },
            { label: "Sep", companies: 52, employees: 2110 },
            { label: "Oct", companies: 55, employees: 2235 },
            { label: "Nov", companies: 58, employees: 2360 },
            { label: "Dec", companies: 61, employees: 2488 },
          ]
        : period === "90d"
          ? [
              { label: "W1", companies: 40, employees: 1760 },
              { label: "W4", companies: 44, employees: 1842 },
              { label: "W7", companies: 47, employees: 1930 },
              { label: "W10", companies: 51, employees: 2044 },
              { label: "W13", companies: 54, employees: 2140 },
            ]
          : [
              { label: "Wk 1", companies: 40, employees: 1768 },
              { label: "Wk 2", companies: 42, employees: 1810 },
              { label: "Wk 3", companies: 45, employees: 1884 },
              { label: "Wk 4", companies: 48, employees: 1962 },
            ];

  const verification: VerificationSlice[] = [
    { status: "Verified", value: kpis.verified, color: "#08BB1E" },
    { status: "Pending review", value: kpis.pendingVerification, color: "#F5A623" },
    { status: "Rejected", value: 3, color: "#FF3B30" },
    {
      status: "Unverified",
      value: Math.max(kpis.companies - kpis.verified - kpis.pendingVerification - 3, 0),
      color: "#59697F",
    },
  ];

  const industries: IndustrySlice[] = [
    { industry: "Facilities", companies: 14, employees: 720 },
    { industry: "Security", companies: 11, employees: 540 },
    { industry: "Hospitality", companies: 9, employees: 410 },
    { industry: "Logistics", companies: 8, employees: 280 },
    { industry: "Healthcare", companies: 6, employees: 218 },
  ];

  const companies: CompanyBusinessSnapshot[] = [
    {
      id: "org-techyx360",
      name: "TechyX360",
      initials: "TE",
      accent: "#051c3d",
      industry: "Facilities",
      plan: "Starter",
      employees: 1,
      clients: 0,
      verification: "Verified",
      accountStatus: "Active",
      joinedAt: "2026-12-08",
    },
    {
      id: "org-acme",
      name: "Acme Outsourcing",
      initials: "AO",
      accent: "#08BB1E",
      industry: "Security",
      plan: "Growth",
      employees: 248,
      clients: 12,
      verification: "Verified",
      accountStatus: "Active",
      joinedAt: "2026-03-12",
    },
    {
      id: "org-harbor",
      name: "Harbor Workforce",
      initials: "HW",
      accent: "#1769ad",
      industry: "Logistics",
      plan: "Professional",
      employees: 412,
      clients: 18,
      verification: "Pending review",
      accountStatus: "Trial",
      joinedAt: "2026-11-02",
    },
    {
      id: "org-brightpath",
      name: "BrightPath Staffing",
      initials: "BP",
      accent: "#7C3AED",
      industry: "Hospitality",
      plan: "Growth",
      employees: 186,
      clients: 9,
      verification: "Verified",
      accountStatus: "Active",
      joinedAt: "2026-06-21",
    },
    {
      id: "org-apex",
      name: "Apex Facilities",
      initials: "AF",
      accent: "#E56717",
      industry: "Facilities",
      plan: "Starter",
      employees: 54,
      clients: 4,
      verification: "Unverified",
      accountStatus: "Active",
      joinedAt: "2026-10-14",
    },
    {
      id: "org-nimbus",
      name: "Nimbus Care",
      initials: "NC",
      accent: "#0A7C66",
      industry: "Healthcare",
      plan: "Enterprise",
      employees: 620,
      clients: 7,
      verification: "Verified",
      accountStatus: "Active",
      joinedAt: "2025-11-30",
    },
    {
      id: "org-redline",
      name: "Redline Security",
      initials: "RS",
      accent: "#B45309",
      industry: "Security",
      plan: "Professional",
      employees: 301,
      clients: 15,
      verification: "Rejected",
      accountStatus: "Suspended",
      joinedAt: "2026-01-18",
    },
    {
      id: "org-lumen",
      name: "Lumen Hospitality",
      initials: "LH",
      accent: "#DB4437",
      industry: "Hospitality",
      plan: "Growth",
      employees: 97,
      clients: 6,
      verification: "Pending review",
      accountStatus: "Trial",
      joinedAt: "2026-12-01",
    },
  ];

  const canned: CannedBusinessReport[] = [
    {
      id: "rpt-company-growth",
      name: "Company growth ledger",
      description: "New, active, and churned organisations for the selected period.",
      category: "Growth",
      formats: ["CSV", "PDF"],
      lastGeneratedAt: "2026-12-12T09:10:00.000Z",
    },
    {
      id: "rpt-verification-pipeline",
      name: "Verification pipeline",
      description: "Pending, approved, and rejected KYB cases with ageing.",
      category: "Verification",
      formats: ["CSV", "PDF"],
      lastGeneratedAt: "2026-12-13T08:02:00.000Z",
    },
    {
      id: "rpt-workforce-by-company",
      name: "Workforce by company",
      description: "Employee headcount, seats used, and client deployments per tenant.",
      category: "Workforce",
      formats: ["CSV"],
      lastGeneratedAt: "2026-12-11T16:40:00.000Z",
    },
    {
      id: "rpt-industry-mix",
      name: "Industry mix",
      description: "Companies and employees grouped by business category.",
      category: "Growth",
      formats: ["CSV", "PDF"],
      lastGeneratedAt: null,
    },
    {
      id: "rpt-onboarding-sla",
      name: "Onboarding SLA",
      description: "Invite-to-first-login and verification turnaround times.",
      category: "Verification",
      formats: ["CSV"],
      lastGeneratedAt: "2026-12-08T11:22:00.000Z",
    },
  ];

  return { kpis, trend, verification, industries, companies, canned };
}
