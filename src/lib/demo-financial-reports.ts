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
  plan: string;
  amount: number;
  status: "Open" | "Past due" | "Partially paid";
  aging: InvoiceAgingStatus;
  issuedAt: string;
  dueAt: string;
};

export type CannedFinancialReport = {
  id: string;
  name: string;
  description: string;
  category: "Collected" | "Outstanding" | "Refunds";
  formats: Array<"CSV" | "PDF">;
  lastGeneratedAt: string | null;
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

export const invoiceStatusStyles: Record<
  OutstandingInvoiceRow["status"],
  string
> = {
  Open: "bg-[#e8f4ff] text-[#1769ad]",
  "Past due": "bg-[#fdecee] text-danger",
  "Partially paid": "bg-[#fff4e5] text-warning",
};

export function formatMoney(amount: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0);
}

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

export function getFinancialReportDemo(period: FinancialReportPeriod) {
  const scale =
    period === "7d" ? 0.22 : period === "30d" ? 1 : period === "90d" ? 2.8 : 11;

  const kpis = {
    mrr: 9_600_000,
    arr: 9_600_000 * 12,
    collected: Math.round(6_300_000 * scale),
    outstanding: Math.round(1_840_000 * (period === "7d" ? 1 : 1)),
    refunds: Math.round(185_000 * scale),
    pastDueInvoices: period === "7d" ? 4 : period === "30d" ? 9 : 14,
  };

  const trend: FinancialTrendPoint[] =
    period === "7d"
      ? [
          { label: "Mon", collected: 320000, outstanding: 1840000, refunds: 0 },
          { label: "Tue", collected: 140000, outstanding: 1910000, refunds: 45000 },
          { label: "Wed", collected: 410000, outstanding: 1760000, refunds: 0 },
          { label: "Thu", collected: 275000, outstanding: 1820000, refunds: 0 },
          { label: "Fri", collected: 400000, outstanding: 1710000, refunds: 120000 },
          { label: "Sat", collected: 90000, outstanding: 1840000, refunds: 0 },
          { label: "Sun", collected: 150000, outstanding: 1840000, refunds: 0 },
        ]
      : period === "12m"
        ? [
            { label: "Jan", collected: 3110000, outstanding: 920000, refunds: 90000 },
            { label: "Feb", collected: 3340000, outstanding: 980000, refunds: 110000 },
            { label: "Mar", collected: 3660000, outstanding: 1040000, refunds: 140000 },
            { label: "Apr", collected: 4005000, outstanding: 1120000, refunds: 95000 },
            { label: "May", collected: 4190000, outstanding: 1210000, refunds: 160000 },
            { label: "Jun", collected: 4580000, outstanding: 1280000, refunds: 120000 },
            { label: "Jul", collected: 4900000, outstanding: 1340000, refunds: 200000 },
            { label: "Aug", collected: 4725000, outstanding: 1410000, refunds: 175000 },
            { label: "Sep", collected: 5190000, outstanding: 1500000, refunds: 210000 },
            { label: "Oct", collected: 4980000, outstanding: 1620000, refunds: 220000 },
            { label: "Nov", collected: 5920000, outstanding: 1710000, refunds: 180000 },
            { label: "Dec", collected: 6050000, outstanding: 1840000, refunds: 250000 },
          ]
        : period === "90d"
          ? [
              { label: "Oct", collected: 4980000, outstanding: 1620000, refunds: 220000 },
              { label: "Nov", collected: 5920000, outstanding: 1710000, refunds: 180000 },
              { label: "Dec", collected: 6050000, outstanding: 1840000, refunds: 250000 },
            ]
          : [
              { label: "Wk 1", collected: 1360000, outstanding: 1520000, refunds: 120000 },
              { label: "Wk 2", collected: 1575000, outstanding: 1610000, refunds: 45000 },
              { label: "Wk 3", collected: 1390000, outstanding: 1740000, refunds: 0 },
              { label: "Wk 4", collected: 1725000, outstanding: 1840000, refunds: 85000 },
            ];

  const plans: PlanRevenueSlice[] = [
    { plan: "Starter", mrr: 480000, companies: 18, color: "#2f8fdb" },
    { plan: "Growth", mrr: 2880000, companies: 16, color: "#08bb1e" },
    { plan: "Professional", mrr: 3240000, companies: 9, color: "#1f9e8f" },
    { plan: "Enterprise", mrr: 3000000, companies: 5, color: "#051c3d" },
  ];

  const aging: AgingSlice[] = [
    { bucket: "Current", amount: 620000, invoices: 7, color: "#08BB1E" },
    { bucket: "1–30 days", amount: 540000, invoices: 5, color: "#F5A623" },
    { bucket: "31–60 days", amount: 410000, invoices: 4, color: "#1769ad" },
    { bucket: "61+ days", amount: 270000, invoices: 3, color: "#FF3B30" },
  ];

  const invoices: OutstandingInvoiceRow[] = [
    {
      id: "inv-1008",
      invoiceNumber: "WV-INV-2026-1008",
      companyId: "org-harbor",
      companyName: "Harbor Workforce",
      initials: "HW",
      accent: "#1769ad",
      plan: "Professional",
      amount: 420000,
      status: "Past due",
      aging: "31–60 days",
      issuedAt: "2026-10-18",
      dueAt: "2026-11-01",
    },
    {
      id: "inv-1014",
      invoiceNumber: "WV-INV-2026-1014",
      companyId: "org-apex",
      companyName: "Apex Facilities",
      initials: "AF",
      accent: "#E56717",
      plan: "Starter",
      amount: 85000,
      status: "Past due",
      aging: "1–30 days",
      issuedAt: "2026-11-20",
      dueAt: "2026-12-04",
    },
    {
      id: "inv-1021",
      invoiceNumber: "WV-INV-2026-1021",
      companyId: "org-lumen",
      companyName: "Lumen Hospitality",
      initials: "LH",
      accent: "#DB4437",
      plan: "Growth",
      amount: 180000,
      status: "Open",
      aging: "Current",
      issuedAt: "2026-12-01",
      dueAt: "2026-12-15",
    },
    {
      id: "inv-1022",
      invoiceNumber: "WV-INV-2026-1022",
      companyId: "org-brightpath",
      companyName: "BrightPath Staffing",
      initials: "BP",
      accent: "#7C3AED",
      plan: "Growth",
      amount: 240000,
      status: "Partially paid",
      aging: "1–30 days",
      issuedAt: "2026-11-28",
      dueAt: "2026-12-12",
    },
    {
      id: "inv-1026",
      invoiceNumber: "WV-INV-2026-1026",
      companyId: "org-acme",
      companyName: "Acme Outsourcing",
      initials: "AO",
      accent: "#08BB1E",
      plan: "Growth",
      amount: 310000,
      status: "Open",
      aging: "Current",
      issuedAt: "2026-12-05",
      dueAt: "2026-12-19",
    },
    {
      id: "inv-0991",
      invoiceNumber: "WV-INV-2026-0991",
      companyId: "org-redline",
      companyName: "Redline Security",
      initials: "RS",
      accent: "#B45309",
      plan: "Professional",
      amount: 270000,
      status: "Past due",
      aging: "61+ days",
      issuedAt: "2026-09-12",
      dueAt: "2026-09-26",
    },
    {
      id: "inv-1030",
      invoiceNumber: "WV-INV-2026-1030",
      companyId: "org-nimbus",
      companyName: "Nimbus Care",
      initials: "NC",
      accent: "#0A7C66",
      plan: "Enterprise",
      amount: 890000,
      status: "Open",
      aging: "Current",
      issuedAt: "2026-12-10",
      dueAt: "2026-12-24",
    },
    {
      id: "inv-1011",
      invoiceNumber: "WV-INV-2026-1011",
      companyId: "org-techyx360",
      companyName: "TechyX360",
      initials: "TE",
      accent: "#051c3d",
      plan: "Starter",
      amount: 45000,
      status: "Partially paid",
      aging: "1–30 days",
      issuedAt: "2026-11-22",
      dueAt: "2026-12-06",
    },
  ];

  const canned: CannedFinancialReport[] = [
    {
      id: "rpt-collections",
      name: "Collections ledger",
      description: "Successful payments, settlements, and method mix for the period.",
      category: "Collected",
      formats: ["CSV", "PDF"],
      lastGeneratedAt: "2026-12-13T07:40:00.000Z",
    },
    {
      id: "rpt-ar-aging",
      name: "Accounts receivable ageing",
      description: "Open invoices by current, 1–30, 31–60, and 61+ day buckets.",
      category: "Outstanding",
      formats: ["CSV", "PDF"],
      lastGeneratedAt: "2026-12-12T16:15:00.000Z",
    },
    {
      id: "rpt-mrr-movement",
      name: "MRR movement",
      description: "New, expansion, contraction, and churned MRR.",
      category: "Collected",
      formats: ["CSV"],
      lastGeneratedAt: "2026-12-11T09:00:00.000Z",
    },
    {
      id: "rpt-refunds",
      name: "Refunds and chargebacks",
      description: "Refunded invoices with reason codes and original payment method.",
      category: "Refunds",
      formats: ["CSV", "PDF"],
      lastGeneratedAt: null,
    },
    {
      id: "rpt-past-due",
      name: "Past-due companies",
      description: "Tenants with overdue balances and last payment attempt.",
      category: "Outstanding",
      formats: ["CSV"],
      lastGeneratedAt: "2026-12-13T11:05:00.000Z",
    },
  ];

  return { kpis, trend, plans, aging, invoices, canned };
}
