export type ConnectorCategory =
  | "HRIS & Workforce"
  | "Attendance"
  | "Payroll & Finance"
  | "Productivity"
  | "Import tools";

export type ConnectorVisibility = "Visible" | "Hidden" | "Coming soon";

export type ConnectorCapability =
  | "Import employees"
  | "Import clients"
  | "Import attendance"
  | "Import leave"
  | "Sync payroll"
  | "Directory sync"
  | "Push notifications";

export type ConnectorQuickTab =
  | "all"
  | "visible"
  | "hidden"
  | "coming"
  | "popular";

export type CompanyConnectorRecord = {
  id: string;
  name: string;
  slug: string;
  provider: string;
  category: ConnectorCategory;
  visibility: ConnectorVisibility;
  description: string;
  initials: string;
  accent: string;
  capabilities: ConnectorCapability[];
  /** Subscription plan slugs that can see this connector when visible */
  planAccess: string[];
  companiesConnected: number;
  docsUrl: string;
  sortOrder: number;
  notes: string;
  updatedAt: string;
};

export const connectorQuickTabs: {
  value: ConnectorQuickTab;
  label: string;
}[] = [
  { value: "all", label: "All" },
  { value: "visible", label: "Visible to companies" },
  { value: "hidden", label: "Hidden" },
  { value: "coming", label: "Coming soon" },
  { value: "popular", label: "Most connected" },
];

export const connectorCategoryOptions: {
  value: ConnectorCategory | "all";
  label: string;
}[] = [
  { value: "all", label: "All categories" },
  { value: "HRIS & Workforce", label: "HRIS & Workforce" },
  { value: "Attendance", label: "Attendance" },
  { value: "Payroll & Finance", label: "Payroll & Finance" },
  { value: "Productivity", label: "Productivity" },
  { value: "Import tools", label: "Import tools" },
];

export const connectorVisibilityOptions: {
  value: ConnectorVisibility | "all";
  label: string;
}[] = [
  { value: "all", label: "All visibility" },
  { value: "Visible", label: "Visible" },
  { value: "Hidden", label: "Hidden" },
  { value: "Coming soon", label: "Coming soon" },
];

export const connectorCapabilityOptions: ConnectorCapability[] = [
  "Import employees",
  "Import clients",
  "Import attendance",
  "Import leave",
  "Sync payroll",
  "Directory sync",
  "Push notifications",
];

export const connectorPlanOptions = [
  { value: "starter", label: "Starter" },
  { value: "growth", label: "Growth" },
  { value: "professional", label: "Professional" },
  { value: "enterprise", label: "Enterprise" },
];

export function matchesConnectorQuickTab(
  item: CompanyConnectorRecord,
  tab: ConnectorQuickTab,
) {
  if (tab === "visible") return item.visibility === "Visible";
  if (tab === "hidden") return item.visibility === "Hidden";
  if (tab === "coming") return item.visibility === "Coming soon";
  if (tab === "popular") return item.companiesConnected >= 5;
  return true;
}

export function getConnectorStats(items: CompanyConnectorRecord[]) {
  return {
    total: items.length,
    visible: items.filter((item) => item.visibility === "Visible").length,
    hidden: items.filter((item) => item.visibility === "Hidden").length,
    comingSoon: items.filter((item) => item.visibility === "Coming soon")
      .length,
    companiesConnected: items.reduce(
      (sum, item) => sum + item.companiesConnected,
      0,
    ),
  };
}

export function formatConnectorTimestamp(iso: string) {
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

export function formatPlanAccess(planAccess: string[]) {
  if (planAccess.length === 0) return "All plans";
  const labels = connectorPlanOptions
    .filter((plan) => planAccess.includes(plan.value))
    .map((plan) => plan.label);
  return labels.length > 0 ? labels.join(", ") : planAccess.join(", ");
}

export function createDemoCompanyConnectors(): CompanyConnectorRecord[] {
  const now = Date.now();
  const daysAgo = (days: number) =>
    new Date(now - days * 24 * 60 * 60 * 1000).toISOString();

  return [
    {
      id: "conn-csv",
      name: "CSV / Excel import",
      slug: "csv-excel-import",
      provider: "WorkVale",
      category: "Import tools",
      visibility: "Visible",
      description:
        "Upload employee, client, or attendance spreadsheets. Baseline import path for every company.",
      initials: "CSV",
      accent: "#051c3d",
      capabilities: [
        "Import employees",
        "Import clients",
        "Import attendance",
        "Import leave",
      ],
      planAccess: [],
      companiesConnected: 18,
      docsUrl: "#",
      sortOrder: 1,
      notes: "Always available. No third-party credentials required.",
      updatedAt: daysAgo(1),
    },
    {
      id: "conn-seamlesshr",
      name: "SeamlessHR",
      slug: "seamlesshr",
      provider: "SeamlessHR",
      category: "HRIS & Workforce",
      visibility: "Visible",
      description:
        "Import existing employee records and organisational structure from SeamlessHR into WorkVale.",
      initials: "SH",
      accent: "#08BB1E",
      capabilities: ["Import employees", "Directory sync", "Import leave"],
      planAccess: ["growth", "professional", "enterprise"],
      companiesConnected: 7,
      docsUrl: "https://seamlesshr.com",
      sortOrder: 2,
      notes: "OAuth + API key. Map departments before first sync.",
      updatedAt: daysAgo(2),
    },
    {
      id: "conn-bamboohr",
      name: "BambooHR",
      slug: "bamboohr",
      provider: "BambooHR",
      category: "HRIS & Workforce",
      visibility: "Visible",
      description:
        "Pull employee profiles and basic employment data for companies migrating from BambooHR.",
      initials: "BH",
      accent: "#73C41D",
      capabilities: ["Import employees", "Directory sync"],
      planAccess: ["professional", "enterprise"],
      companiesConnected: 4,
      docsUrl: "https://www.bamboohr.com",
      sortOrder: 3,
      notes: "Requires company subdomain + API key.",
      updatedAt: daysAgo(5),
    },
    {
      id: "conn-zoho-people",
      name: "Zoho People",
      slug: "zoho-people",
      provider: "Zoho",
      category: "HRIS & Workforce",
      visibility: "Hidden",
      description:
        "Import workforce and leave balances from Zoho People. Hidden until mapping templates are final.",
      initials: "ZP",
      accent: "#E56717",
      capabilities: ["Import employees", "Import leave", "Directory sync"],
      planAccess: ["professional", "enterprise"],
      companiesConnected: 0,
      docsUrl: "https://www.zoho.com/people/",
      sortOrder: 4,
      notes: "Keep hidden until leave balance mapping is QA’d.",
      updatedAt: daysAgo(8),
    },
    {
      id: "conn-google-workspace",
      name: "Google Workspace directory",
      slug: "google-workspace-directory",
      provider: "Google",
      category: "Productivity",
      visibility: "Visible",
      description:
        "Sync users from Google Workspace as a starting roster, then enrich employment fields in WorkVale.",
      initials: "GW",
      accent: "#4285F4",
      capabilities: ["Directory sync", "Import employees"],
      planAccess: ["growth", "professional", "enterprise"],
      companiesConnected: 9,
      docsUrl: "https://developers.google.com/admin-sdk",
      sortOrder: 5,
      notes: "Domain-wide delegation recommended for org admins.",
      updatedAt: daysAgo(3),
    },
    {
      id: "conn-biometric",
      name: "Biometric attendance",
      slug: "biometric-attendance",
      provider: "ZKTeco / compatible",
      category: "Attendance",
      visibility: "Coming soon",
      description:
        "Import clock-in events from supported biometric terminals at client sites.",
      initials: "BIO",
      accent: "#7C3AED",
      capabilities: ["Import attendance"],
      planAccess: ["professional", "enterprise"],
      companiesConnected: 0,
      docsUrl: "#",
      sortOrder: 6,
      notes: "Phase buffer — device mapping not production-ready.",
      updatedAt: daysAgo(12),
    },
    {
      id: "conn-paystack-company",
      name: "Paystack (company billing)",
      slug: "paystack-company",
      provider: "Paystack",
      category: "Payroll & Finance",
      visibility: "Visible",
      description:
        "Let companies collect client invoice payments via Paystack using their own merchant keys.",
      initials: "PS",
      accent: "#0BA4DB",
      capabilities: ["Sync payroll"],
      planAccess: [],
      companiesConnected: 11,
      docsUrl: "https://paystack.com/docs",
      sortOrder: 7,
      notes: "Company-owned keys. Distinct from platform Paystack.",
      updatedAt: daysAgo(1),
    },
    {
      id: "conn-successfactors",
      name: "SAP SuccessFactors",
      slug: "sap-successfactors",
      provider: "SAP",
      category: "HRIS & Workforce",
      visibility: "Coming soon",
      description:
        "Enterprise HRIS import for large outsourcers already on SuccessFactors.",
      initials: "SF",
      accent: "#0070F2",
      capabilities: ["Import employees", "Directory sync", "Import leave"],
      planAccess: ["enterprise"],
      companiesConnected: 0,
      docsUrl: "https://www.sap.com/products/hcm.html",
      sortOrder: 8,
      notes: "Enterprise-only when released.",
      updatedAt: daysAgo(20),
    },
    {
      id: "conn-microsoft-entra",
      name: "Microsoft Entra ID",
      slug: "microsoft-entra",
      provider: "Microsoft",
      category: "Productivity",
      visibility: "Hidden",
      description:
        "Directory sync from Microsoft 365 / Entra ID for companies standardising on Microsoft identity.",
      initials: "ME",
      accent: "#00A4EF",
      capabilities: ["Directory sync", "Import employees"],
      planAccess: ["professional", "enterprise"],
      companiesConnected: 1,
      docsUrl: "https://learn.microsoft.com/entra/",
      sortOrder: 9,
      notes: "Hidden pending consent screen copy review.",
      updatedAt: daysAgo(6),
    },
  ];
}
