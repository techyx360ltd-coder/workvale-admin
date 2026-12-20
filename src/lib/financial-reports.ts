export type FinancialReportPeriod = "7d" | "30d" | "90d" | "12m";

export type InvoiceAgingStatus =
  | "Current"
  | "1–30 days"
  | "31–60 days"
  | "61+ days";

export type FinancialReportQuickTab =
  | "all"
  | "collected"
  | "outstanding"
  | "refunds";

export type FinancialTrendPoint = {
  label: string;
  collected: number;
  outstanding: number;
  refunds: number;
};

export type PlanRevenueSlice = {
  plan: string;
  mrr: number;
  companies: number;
  color: string;
};

export type AgingSlice = {
  bucket: InvoiceAgingStatus;
  amount: number;
  invoices: number;
  color: string;
};

export type OutstandingInvoiceRow = {
  id: string;
  invoiceNumber: string;
  companyId: string;
  companyName: string;
  initials: string;
  accent: string;
  plan: string | null;
  amount: number;
  status: "Open" | "Past due" | "Partially paid";
  aging: InvoiceAgingStatus;
  issuedAt: string;
  dueAt: string;
};

export type FinancialReport = {
  period: FinancialReportPeriod;
  generatedAt: string;
  kpis: {
    mrr: number;
    arr: number;
    collected: number;
    outstanding: number;
    refunds: number;
    pastDueInvoices: number;
  };
  trend: FinancialTrendPoint[];
  plans: PlanRevenueSlice[];
  aging: AgingSlice[];
  invoices: OutstandingInvoiceRow[];
};

export type CannedFinancialReport = {
  id: string;
  name: string;
  description: string;
  category: "Collected" | "Outstanding" | "Refunds";
  formats: Array<"CSV" | "PDF">;
};

export const financialReportPeriodOptions: {
  value: FinancialReportPeriod;
  label: string;
}[] = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "12m", label: "Last 12 months" },
];

export const financialReportQuickTabs: {
  value: FinancialReportQuickTab;
  label: string;
}[] = [
  { value: "all", label: "Overview" },
  { value: "collected", label: "Collected" },
  { value: "outstanding", label: "Outstanding" },
  { value: "refunds", label: "Refunds" },
];

export function formatMoney(amount: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export const cannedFinancialReports: CannedFinancialReport[] = [
  {
    id: "rpt-collections",
    name: "Collections ledger",
    description: "Successful payments, settlements, and method mix for the period.",
    category: "Collected",
    formats: ["CSV", "PDF"],
  },
  {
    id: "rpt-ar-aging",
    name: "Accounts receivable ageing",
    description: "Open invoices by current, 1–30, 31–60, and 61+ day buckets.",
    category: "Outstanding",
    formats: ["CSV", "PDF"],
  },
  {
    id: "rpt-mrr-movement",
    name: "MRR movement",
    description: "New, expansion, contraction, and churned MRR.",
    category: "Collected",
    formats: ["CSV"],
  },
  {
    id: "rpt-refunds",
    name: "Refunds and chargebacks",
    description: "Refunded invoices with reason codes and original payment method.",
    category: "Refunds",
    formats: ["CSV", "PDF"],
  },
  {
    id: "rpt-past-due",
    name: "Past-due companies",
    description: "Tenants with overdue balances and last payment attempt.",
    category: "Outstanding",
    formats: ["CSV"],
  },
];
