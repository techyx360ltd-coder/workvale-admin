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

export type CompanyAccountStatus =
  | "Active"
  | "Trial"
  | "Pending"
  | "Suspended"
  | "Inactive"
  | "Draft";

export type CompanyBusinessSnapshot = {
  id: string;
  name: string;
  initials: string;
  accent: string;
  industry: string;
  plan: string | null;
  employees: number;
  clients: number;
  verification: VerificationMixStatus;
  accountStatus: CompanyAccountStatus;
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

export type BusinessReport = {
  period: BusinessReportPeriod;
  generatedAt: string;
  kpis: {
    companies: number;
    newThisPeriod: number;
    verified: number;
    pendingVerification: number;
    employees: number;
    activeCompanies: number;
  };
  trend: BusinessTrendPoint[];
  verification: VerificationSlice[];
  industries: IndustrySlice[];
  companies: CompanyBusinessSnapshot[];
};

export type CannedBusinessReport = {
  id: string;
  name: string;
  description: string;
  category: "Growth" | "Verification" | "Workforce";
  formats: Array<"CSV" | "PDF">;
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

export const cannedBusinessReports: CannedBusinessReport[] = [
  {
    id: "rpt-company-growth",
    name: "Company growth ledger",
    description: "New, active, and churned organisations for the selected period.",
    category: "Growth",
    formats: ["CSV", "PDF"],
  },
  {
    id: "rpt-verification-pipeline",
    name: "Verification pipeline",
    description: "Pending, approved, and rejected KYB cases with ageing.",
    category: "Verification",
    formats: ["CSV", "PDF"],
  },
  {
    id: "rpt-workforce-by-company",
    name: "Workforce by company",
    description: "Employee headcount, seats used, and client deployments per tenant.",
    category: "Workforce",
    formats: ["CSV"],
  },
  {
    id: "rpt-industry-mix",
    name: "Industry mix",
    description: "Companies and employees grouped by business category.",
    category: "Growth",
    formats: ["CSV", "PDF"],
  },
  {
    id: "rpt-onboarding-sla",
    name: "Onboarding SLA",
    description: "Invite-to-first-login and verification turnaround times.",
    category: "Verification",
    formats: ["CSV"],
  },
];
