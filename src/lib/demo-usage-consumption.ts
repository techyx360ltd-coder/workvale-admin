export type UsagePeriod = "7d" | "30d" | "90d";

export type UsageHealth = "Healthy" | "Near limit" | "Over limit";

export type UsageQuickTab = "all" | "healthy" | "near" | "over";

export type UsageTrendPoint = {
  label: string;
  seats: number;
  apiCalls: number;
};

export type CompanyUsageRecord = {
  id: string;
  companyId: string;
  companyName: string;
  initials: string;
  accent: string;
  plan: string;
  seatsUsed: number;
  seatsAllowance: number;
  storageUsedMb: number;
  storageAllowanceMb: number;
  apiCalls: number;
  apiAllowance: number;
  aiCreditsUsed: number;
  aiCreditsAllowance: number;
  health: UsageHealth;
};

export const usagePeriodOptions: { value: UsagePeriod; label: string }[] = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
];

export const usageQuickTabs: { id: UsageQuickTab; label: string }[] = [
  { id: "all", label: "All companies" },
  { id: "healthy", label: "Healthy" },
  { id: "near", label: "Near limit" },
  { id: "over", label: "Over limit" },
];

export const usagePlanOptions = [
  "Starter",
  "Growth",
  "Professional",
  "Enterprise",
];

const trendByPeriod: Record<UsagePeriod, UsageTrendPoint[]> = {
  "7d": [
    { label: "Mon", seats: 4120, apiCalls: 18400 },
    { label: "Tue", seats: 4188, apiCalls: 20120 },
    { label: "Wed", seats: 4210, apiCalls: 17640 },
    { label: "Thu", seats: 4295, apiCalls: 22310 },
    { label: "Fri", seats: 4360, apiCalls: 24880 },
    { label: "Sat", seats: 4382, apiCalls: 12110 },
    { label: "Sun", seats: 4394, apiCalls: 9800 },
  ],
  "30d": [
    { label: "W1", seats: 3920, apiCalls: 84200 },
    { label: "W2", seats: 4085, apiCalls: 90140 },
    { label: "W3", seats: 4210, apiCalls: 96880 },
    { label: "W4", seats: 4394, apiCalls: 105260 },
  ],
  "90d": [
    { label: "Oct", seats: 3510, apiCalls: 286400 },
    { label: "Nov", seats: 3980, apiCalls: 341200 },
    { label: "Dec", seats: 4394, apiCalls: 376480 },
  ],
};

function usageRatio(used: number, allowance: number) {
  if (allowance <= 0) return 0;
  return used / allowance;
}

function healthFromRatios(ratios: number[]): UsageHealth {
  const peak = Math.max(...ratios);
  if (peak > 1) return "Over limit";
  if (peak >= 0.85) return "Near limit";
  return "Healthy";
}

function makeUsage(
  input: Omit<CompanyUsageRecord, "health">,
): CompanyUsageRecord {
  return {
    ...input,
    health: healthFromRatios([
      usageRatio(input.seatsUsed, input.seatsAllowance),
      usageRatio(input.storageUsedMb, input.storageAllowanceMb),
      usageRatio(input.apiCalls, input.apiAllowance),
      usageRatio(input.aiCreditsUsed, input.aiCreditsAllowance),
    ]),
  };
}

export const demoCompanyUsage: CompanyUsageRecord[] = [
  makeUsage({
    id: "use_01",
    companyId: "c1",
    companyName: "Global Talent Solutions",
    initials: "GT",
    accent: "#08bb1e",
    plan: "Professional",
    seatsUsed: 980,
    seatsAllowance: 1000,
    storageUsedMb: 18400,
    storageAllowanceMb: 25000,
    apiCalls: 48200,
    apiAllowance: 80000,
    aiCreditsUsed: 620,
    aiCreditsAllowance: 2000,
  }),
  makeUsage({
    id: "use_02",
    companyId: "c2",
    companyName: "Acme Outsourcing Ltd",
    initials: "AO",
    accent: "#08bb1e",
    plan: "Growth",
    seatsUsed: 188,
    seatsAllowance: 250,
    storageUsedMb: 4200,
    storageAllowanceMb: 8000,
    apiCalls: 12600,
    apiAllowance: 25000,
    aiCreditsUsed: 140,
    aiCreditsAllowance: 500,
  }),
  makeUsage({
    id: "use_03",
    companyId: "c3",
    companyName: "Bright Workforce Ltd",
    initials: "BW",
    accent: "#d4921a",
    plan: "Starter",
    seatsUsed: 61,
    seatsAllowance: 50,
    storageUsedMb: 2100,
    storageAllowanceMb: 2000,
    apiCalls: 5400,
    apiAllowance: 5000,
    aiCreditsUsed: 40,
    aiCreditsAllowance: 100,
  }),
  makeUsage({
    id: "use_04",
    companyId: "c4",
    companyName: "Nexus Facility Partners",
    initials: "NF",
    accent: "#1f9e8f",
    plan: "Growth",
    seatsUsed: 214,
    seatsAllowance: 250,
    storageUsedMb: 6900,
    storageAllowanceMb: 8000,
    apiCalls: 22100,
    apiAllowance: 25000,
    aiCreditsUsed: 410,
    aiCreditsAllowance: 500,
  }),
  makeUsage({
    id: "use_05",
    companyId: "c5",
    companyName: "PrimeGuard Security Co",
    initials: "PG",
    accent: "#051c3d",
    plan: "Enterprise",
    seatsUsed: 2460,
    seatsAllowance: 5000,
    storageUsedMb: 41200,
    storageAllowanceMb: 100000,
    apiCalls: 88400,
    apiAllowance: 200000,
    aiCreditsUsed: 1800,
    aiCreditsAllowance: 10000,
  }),
  makeUsage({
    id: "use_06",
    companyId: "c6",
    companyName: "Horizon Temp Staffing",
    initials: "HT",
    accent: "#2f8fdb",
    plan: "Starter",
    seatsUsed: 32,
    seatsAllowance: 50,
    storageUsedMb: 640,
    storageAllowanceMb: 2000,
    apiCalls: 1800,
    apiAllowance: 5000,
    aiCreditsUsed: 12,
    aiCreditsAllowance: 100,
  }),
  makeUsage({
    id: "use_07",
    companyId: "c7",
    companyName: "Vertex People Group",
    initials: "VP",
    accent: "#c94b6a",
    plan: "Professional",
    seatsUsed: 1040,
    seatsAllowance: 1000,
    storageUsedMb: 19800,
    storageAllowanceMb: 25000,
    apiCalls: 61200,
    apiAllowance: 80000,
    aiCreditsUsed: 1540,
    aiCreditsAllowance: 2000,
  }),
  makeUsage({
    id: "use_08",
    companyId: "c8",
    companyName: "Atlas Contract Services",
    initials: "AC",
    accent: "#7c3aed",
    plan: "Growth",
    seatsUsed: 96,
    seatsAllowance: 250,
    storageUsedMb: 1500,
    storageAllowanceMb: 8000,
    apiCalls: 7400,
    apiAllowance: 25000,
    aiCreditsUsed: 80,
    aiCreditsAllowance: 500,
  }),
];

export function getUsageTrend(period: UsagePeriod) {
  return trendByPeriod[period];
}

export function getUsageStats(items: CompanyUsageRecord[]) {
  const seatsUsed = items.reduce((sum, item) => sum + item.seatsUsed, 0);
  const seatsAllowance = items.reduce(
    (sum, item) => sum + item.seatsAllowance,
    0,
  );
  const apiCalls = items.reduce((sum, item) => sum + item.apiCalls, 0);

  return {
    companies: items.length,
    seatsUsed,
    seatsAllowance,
    apiCalls,
    nearLimit: items.filter((item) => item.health === "Near limit").length,
    overLimit: items.filter((item) => item.health === "Over limit").length,
  };
}

export function formatUsageCount(value: number) {
  return value.toLocaleString("en-NG");
}

export function formatStorage(mb: number) {
  if (mb >= 1000) {
    const gb = mb / 1000;
    return `${gb >= 10 ? Math.round(gb) : gb.toFixed(1)} GB`;
  }
  return `${mb.toLocaleString("en-NG")} MB`;
}

export function usagePercent(used: number, allowance: number) {
  if (allowance <= 0) return 0;
  return Math.round((used / allowance) * 100);
}
