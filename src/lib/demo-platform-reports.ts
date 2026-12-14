export type PlatformReportPeriod = "7d" | "30d" | "90d" | "12m";

export type PlatformHealth = "Healthy" | "Degraded" | "Incident";

export type PlatformReportQuickTab =
  | "all"
  | "reliability"
  | "usage"
  | "support";

export type PlatformTrendPoint = {
  label: string;
  apiCalls: number;
  activity: number;
  tickets: number;
};

export type ServiceHealthRow = {
  id: string;
  name: string;
  category: "Core" | "Billing" | "Messaging" | "Storage";
  health: PlatformHealth;
  uptime: number;
  latencyMs: number;
  incidents: number;
};

export type UsageByPlanRow = {
  plan: string;
  companies: number;
  apiCalls: number;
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

export type CannedPlatformReport = {
  id: string;
  name: string;
  description: string;
  category: "Reliability" | "Usage" | "Support";
  formats: Array<"CSV" | "PDF">;
  lastGeneratedAt: string | null;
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

export const healthStyles: Record<PlatformHealth, string> = {
  Healthy: "bg-[#e8f9ea] text-primary",
  Degraded: "bg-[#fff4e5] text-warning",
  Incident: "bg-[#fdecee] text-danger",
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

export function getPlatformReportDemo(period: PlatformReportPeriod) {
  const kpis = {
    uptime:
      period === "7d" ? 99.98 : period === "30d" ? 99.94 : period === "90d" ? 99.91 : 99.87,
    apiCalls:
      period === "7d" ? 48200 : period === "30d" ? 186400 : period === "90d" ? 512000 : 2_140_000,
    activityEvents:
      period === "7d" ? 840 : period === "30d" ? 3120 : period === "90d" ? 9100 : 38400,
    openTickets: 7,
    incidents:
      period === "7d" ? 0 : period === "30d" ? 1 : period === "90d" ? 2 : 5,
    storageGb: 186.4,
  };

  const trend: PlatformTrendPoint[] =
    period === "7d"
      ? [
          { label: "Mon", apiCalls: 6200, activity: 110, tickets: 1 },
          { label: "Tue", apiCalls: 7100, activity: 128, tickets: 0 },
          { label: "Wed", apiCalls: 6800, activity: 141, tickets: 2 },
          { label: "Thu", apiCalls: 7400, activity: 119, tickets: 1 },
          { label: "Fri", apiCalls: 8100, activity: 156, tickets: 2 },
          { label: "Sat", apiCalls: 4200, activity: 64, tickets: 0 },
          { label: "Sun", apiCalls: 4400, activity: 72, tickets: 1 },
        ]
      : period === "12m"
        ? [
            { label: "Jan", apiCalls: 120000, activity: 2100, tickets: 18 },
            { label: "Feb", apiCalls: 132000, activity: 2280, tickets: 16 },
            { label: "Mar", apiCalls: 148000, activity: 2510, tickets: 21 },
            { label: "Apr", apiCalls: 155000, activity: 2640, tickets: 19 },
            { label: "May", apiCalls: 168000, activity: 2810, tickets: 22 },
            { label: "Jun", apiCalls: 174000, activity: 2990, tickets: 24 },
            { label: "Jul", apiCalls: 181000, activity: 3120, tickets: 20 },
            { label: "Aug", apiCalls: 176000, activity: 3050, tickets: 18 },
            { label: "Sep", apiCalls: 192000, activity: 3280, tickets: 26 },
            { label: "Oct", apiCalls: 201000, activity: 3410, tickets: 23 },
            { label: "Nov", apiCalls: 214000, activity: 3560, tickets: 25 },
            { label: "Dec", apiCalls: 228000, activity: 3720, tickets: 28 },
          ]
        : period === "90d"
          ? [
              { label: "Oct", apiCalls: 148000, activity: 2700, tickets: 18 },
              { label: "Nov", apiCalls: 171000, activity: 3010, tickets: 21 },
              { label: "Dec", apiCalls: 193000, activity: 3390, tickets: 24 },
            ]
          : [
              { label: "Wk 1", apiCalls: 41200, activity: 720, tickets: 4 },
              { label: "Wk 2", apiCalls: 44800, activity: 780, tickets: 6 },
              { label: "Wk 3", apiCalls: 46900, activity: 810, tickets: 5 },
              { label: "Wk 4", apiCalls: 53500, activity: 810, tickets: 7 },
            ];

  const services: ServiceHealthRow[] = [
    {
      id: "svc-api",
      name: "Public API",
      category: "Core",
      health: "Healthy",
      uptime: 99.98,
      latencyMs: 142,
      incidents: 0,
    },
    {
      id: "svc-auth",
      name: "Auth & invites",
      category: "Core",
      health: "Healthy",
      uptime: 99.99,
      latencyMs: 88,
      incidents: 0,
    },
    {
      id: "svc-billing",
      name: "Billing webhooks",
      category: "Billing",
      health: period === "7d" ? "Healthy" : "Degraded",
      uptime: 99.72,
      latencyMs: 310,
      incidents: period === "7d" ? 0 : 1,
    },
    {
      id: "svc-mail",
      name: "ZeptoMail",
      category: "Messaging",
      health: "Healthy",
      uptime: 99.95,
      latencyMs: 420,
      incidents: 0,
    },
    {
      id: "svc-storage",
      name: "Object storage",
      category: "Storage",
      health: "Incident",
      uptime: 98.4,
      latencyMs: 890,
      incidents: 1,
    },
    {
      id: "svc-realtime",
      name: "Realtime / sockets",
      category: "Core",
      health: "Healthy",
      uptime: 99.91,
      latencyMs: 64,
      incidents: 0,
    },
  ];

  const usageByPlan: UsageByPlanRow[] = [
    { plan: "Starter", companies: 18, apiCalls: 28400, storageGb: 12.4, color: "#2f8fdb" },
    { plan: "Growth", companies: 16, apiCalls: 61200, storageGb: 48.1, color: "#08bb1e" },
    { plan: "Professional", companies: 9, apiCalls: 54100, storageGb: 61.8, color: "#1f9e8f" },
    { plan: "Enterprise", companies: 5, apiCalls: 42700, storageGb: 64.1, color: "#051c3d" },
  ];

  const tickets: SupportSnapshotRow[] = [
    {
      id: "t-1",
      reference: "WV-SUP-2026-0042",
      companyName: "Harbor Workforce",
      initials: "HW",
      accent: "#1769ad",
      type: "Support",
      priority: "High",
      status: "Open",
      openedAt: "2026-12-13",
    },
    {
      id: "t-2",
      reference: "WV-CMP-2026-0008",
      companyName: "Redline Security",
      initials: "RS",
      accent: "#B45309",
      type: "Complaint",
      priority: "Urgent",
      status: "In progress",
      openedAt: "2026-12-12",
    },
    {
      id: "t-3",
      reference: "WV-SUP-2026-0041",
      companyName: "Apex Facilities",
      initials: "AF",
      accent: "#E56717",
      type: "Support",
      priority: "Medium",
      status: "Waiting on company",
      openedAt: "2026-12-11",
    },
    {
      id: "t-4",
      reference: "WV-SUP-2026-0039",
      companyName: "Lumen Hospitality",
      initials: "LH",
      accent: "#DB4437",
      type: "Support",
      priority: "Low",
      status: "Open",
      openedAt: "2026-12-10",
    },
    {
      id: "t-5",
      reference: "WV-CMP-2026-0007",
      companyName: "BrightPath Staffing",
      initials: "BP",
      accent: "#7C3AED",
      type: "Complaint",
      priority: "High",
      status: "In progress",
      openedAt: "2026-12-09",
    },
    {
      id: "t-6",
      reference: "WV-SUP-2026-0036",
      companyName: "TechyX360",
      initials: "TE",
      accent: "#051c3d",
      type: "Support",
      priority: "Medium",
      status: "Open",
      openedAt: "2026-12-08",
    },
  ];

  const canned: CannedPlatformReport[] = [
    {
      id: "rpt-uptime",
      name: "Uptime & incidents",
      description: "Service availability, incident windows, and mean time to recover.",
      category: "Reliability",
      formats: ["CSV", "PDF"],
      lastGeneratedAt: "2026-12-13T06:30:00.000Z",
    },
    {
      id: "rpt-api-usage",
      name: "API usage by tenant",
      description: "Request volume, errors, and top endpoints per company.",
      category: "Usage",
      formats: ["CSV"],
      lastGeneratedAt: "2026-12-12T18:10:00.000Z",
    },
    {
      id: "rpt-audit-export",
      name: "Platform activity export",
      description: "Admin audit events for the selected period.",
      category: "Reliability",
      formats: ["CSV", "PDF"],
      lastGeneratedAt: "2026-12-13T08:00:00.000Z",
    },
    {
      id: "rpt-support-sla",
      name: "Support SLA",
      description: "First response and resolution times by priority.",
      category: "Support",
      formats: ["CSV", "PDF"],
      lastGeneratedAt: null,
    },
    {
      id: "rpt-storage",
      name: "Storage consumption",
      description: "Object storage by organisation and document type.",
      category: "Usage",
      formats: ["CSV"],
      lastGeneratedAt: "2026-12-11T14:22:00.000Z",
    },
  ];

  return { kpis, trend, services, usageByPlan, tickets, canned };
}
