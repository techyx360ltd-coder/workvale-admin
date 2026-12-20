export type PlatformReportPeriod = "7d" | "30d" | "90d" | "12m";

export type PlatformHealth = "Healthy" | "Degraded" | "Down";

export type PlatformReportQuickTab =
  | "all"
  | "reliability"
  | "usage"
  | "support";

export type PlatformTrendPoint = {
  label: string;
  activity: number;
  tickets: number;
};

export type ServiceHealthRow = {
  id: string;
  name: string;
  health: PlatformHealth;
  latencyMs: number | null;
  detail: string;
};

export type UsageByPlanRow = {
  plan: string;
  companies: number;
  storageGb: number;
  color: string;
};

export type SupportSnapshotRow = {
  id: string;
  reference: string;
  companyName: string;
  initials: string;
  accent: string;
  type: "Support" | "Complaint";
  priority: "Low" | "Medium" | "High" | "Urgent";
  status: "Open" | "In progress" | "Waiting on company";
  openedAt: string;
};

export type PlatformReport = {
  period: PlatformReportPeriod;
  generatedAt: string;
  kpis: {
    activityEvents: number;
    openTickets: number;
    storageGb: number;
    uptime: number | null;
    incidents: number | null;
    apiCalls: number | null;
  };
  trend: PlatformTrendPoint[];
  usageByPlan: UsageByPlanRow[];
  tickets: SupportSnapshotRow[];
};

export type CannedPlatformReport = {
  id: string;
  name: string;
  description: string;
  category: "Reliability" | "Usage" | "Support";
  formats: Array<"CSV" | "PDF">;
};

export const platformReportPeriodOptions: {
  value: PlatformReportPeriod;
  label: string;
}[] = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "12m", label: "Last 12 months" },
];

export const platformReportQuickTabs: {
  value: PlatformReportQuickTab;
  label: string;
}[] = [
  { value: "all", label: "Overview" },
  { value: "reliability", label: "Reliability" },
  { value: "usage", label: "Usage" },
  { value: "support", label: "Support" },
];

export const cannedPlatformReports: CannedPlatformReport[] = [
  {
    id: "rpt-uptime",
    name: "Uptime & incidents",
    description: "Service availability, incident windows, and mean time to recover.",
    category: "Reliability",
    formats: ["CSV", "PDF"],
  },
  {
    id: "rpt-api-usage",
    name: "API usage by tenant",
    description: "Request volume, errors, and top endpoints per company.",
    category: "Usage",
    formats: ["CSV"],
  },
  {
    id: "rpt-audit-export",
    name: "Platform activity export",
    description: "Admin audit events for the selected period.",
    category: "Reliability",
    formats: ["CSV", "PDF"],
  },
  {
    id: "rpt-support-sla",
    name: "Support SLA",
    description: "First response and resolution times by priority.",
    category: "Support",
    formats: ["CSV", "PDF"],
  },
  {
    id: "rpt-storage",
    name: "Storage consumption",
    description: "Object storage by organisation and document type.",
    category: "Usage",
    formats: ["CSV"],
  },
];
