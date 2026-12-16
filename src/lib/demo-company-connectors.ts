export type ConnectorCategory =
  | "Messaging"
  | "Payroll & Finance"
  | "Attendance"
  | "HR & Productivity"
  | "Developer"
  | "Data import";

export type CompanyConnectorConfig = {
  kind?: string;
  providerType?: string;
  importTargets?: string[];
  googleClientId?: string;
  googleClientSecret?: string;
};

export type ConnectorVisibility = "visible" | "hidden" | "coming_soon";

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
  category: string;
  visibility: ConnectorVisibility;
  description: string;
  initials: string;
  accent: string;
  logoKey: string | null;
  logoUrl: string | null;
  features: string[];
  /** Subscription plan slugs that can see this connector when visible. Empty = all plans. */
  planAccess: string[];
  companiesConnected: number;
  docsUrl: string;
  sortOrder: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
  config?: CompanyConnectorConfig;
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
  { value: "Messaging", label: "Messaging" },
  { value: "Payroll & Finance", label: "Payroll & Finance" },
  { value: "Attendance", label: "Attendance" },
  { value: "HR & Productivity", label: "HR & Productivity" },
  { value: "Developer", label: "Developer" },
  { value: "Data import", label: "Data import" },
];

export const connectorVisibilityOptions: {
  value: ConnectorVisibility | "all";
  label: string;
}[] = [
  { value: "all", label: "All visibility" },
  { value: "visible", label: "Visible" },
  { value: "hidden", label: "Hidden" },
  { value: "coming_soon", label: "Coming soon" },
];

/** Suggested feature chips for the editor. Records may also store custom features. */
export const connectorCapabilityOptions: string[] = [
  "Invites",
  "Leave notices",
  "Security alerts",
  "OTP",
  "Urgent alerts",
  "Attendance reminders",
  "Supervisor alerts",
  "Subscription billing",
  "Invoice payments",
  "Webhooks",
  "Clock-in sync",
  "GPS check-in",
  "API keys",
  "Event subscriptions",
  "Import employees",
  "Column matching",
  "Preview before save",
  "Import history",
];

/** Spreadsheet imports a Data import connector can unlock for companies. */
export const csvImportTargetOptions: {
  value: string;
  label: string;
  description: string;
}[] = [
  {
    value: "employees_internal",
    label: "Employees (internal)",
    description: "Staff who work for the company.",
  },
  {
    value: "employees_outsourced",
    label: "Employees (outsourced)",
    description: "Staff placed with a client company.",
  },
  {
    value: "employees_candidate",
    label: "Candidates",
    description: "People in the hiring pipeline.",
  },
];

/** Fallback labels when live subscription plans have not loaded yet. */
export const connectorPlanOptions = [
  { value: "free-trial", label: "Free Trial" },
  { value: "starter", label: "Starter" },
  { value: "growth", label: "Growth" },
  { value: "professional", label: "Professional" },
  { value: "enterprise", label: "Enterprise" },
];

export function connectorVisibilityLabel(visibility: ConnectorVisibility) {
  return (
    connectorVisibilityOptions.find((option) => option.value === visibility)
      ?.label ?? visibility
  );
}

export function matchesConnectorQuickTab(
  item: CompanyConnectorRecord,
  tab: ConnectorQuickTab,
) {
  if (tab === "visible") return item.visibility === "visible";
  if (tab === "hidden") return item.visibility === "hidden";
  if (tab === "coming") return item.visibility === "coming_soon";
  if (tab === "popular") return item.companiesConnected >= 5;
  return true;
}

export function getConnectorStats(items: CompanyConnectorRecord[]) {
  return {
    total: items.length,
    visible: items.filter((item) => item.visibility === "visible").length,
    hidden: items.filter((item) => item.visibility === "hidden").length,
    comingSoon: items.filter((item) => item.visibility === "coming_soon")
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

export function formatPlanAccess(
  planAccess: string[],
  planOptions: { value: string; label: string }[] = connectorPlanOptions,
) {
  if (planAccess.length === 0) return "All plans";
  const labelBySlug = new Map(
    planOptions.map((plan) => [plan.value, plan.label] as const),
  );
  return planAccess
    .map((slug) => labelBySlug.get(slug) ?? slug)
    .join(", ");
}

export function createDemoCompanyConnectors(): CompanyConnectorRecord[] {
  return [];
}
