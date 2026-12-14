export type ActivityCategory =
  | "Companies"
  | "Subscriptions"
  | "Verification"
  | "Invoices"
  | "Payments"
  | "Invites"
  | "Plans"
  | "Workforce"
  | "Categories"
  | "Security"
  | "Other";

export type ActivityTimeRange = "today" | "7d" | "30d" | "all";

export type ActivityQuickTab =
  | "all"
  | "companies"
  | "billing"
  | "access"
  | "catalog";

export type PlatformActivityRecord = {
  id: string;
  action: string;
  title: string;
  detail: string | null;
  category: ActivityCategory;
  organisationId: string | null;
  organisationName: string | null;
  actorName: string | null;
  actorEmail: string | null;
  createdAt: string;
};

export const activityQuickTabs: { value: ActivityQuickTab; label: string }[] = [
  { value: "all", label: "All activity" },
  { value: "companies", label: "Companies" },
  { value: "billing", label: "Billing" },
  { value: "access", label: "Access" },
  { value: "catalog", label: "Catalog" },
];

export const activityCategoryOptions: {
  value: ActivityCategory | "all";
  label: string;
}[] = [
  { value: "all", label: "All categories" },
  { value: "Companies", label: "Companies" },
  { value: "Subscriptions", label: "Subscriptions" },
  { value: "Verification", label: "Verification" },
  { value: "Invoices", label: "Invoices" },
  { value: "Payments", label: "Payments" },
  { value: "Invites", label: "Invites" },
  { value: "Plans", label: "Plans" },
  { value: "Workforce", label: "Workforce" },
  { value: "Categories", label: "Categories" },
  { value: "Security", label: "Security" },
  { value: "Other", label: "Other" },
];

export const activityTimeRangeOptions: {
  value: ActivityTimeRange;
  label: string;
}[] = [
  { value: "today", label: "Today" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "all", label: "All time" },
];

const billingCategories = new Set<ActivityCategory>([
  "Subscriptions",
  "Invoices",
  "Payments",
]);

const accessCategories = new Set<ActivityCategory>(["Invites", "Security"]);

const catalogCategories = new Set<ActivityCategory>(["Plans", "Categories"]);

export function categoryForAction(action: string): ActivityCategory {
  if (action.startsWith("organisation.subscription")) return "Subscriptions";
  if (action.startsWith("organisation.verification")) return "Verification";
  if (action.startsWith("organisation.")) return "Companies";
  if (action.startsWith("platform_invoice.")) return "Invoices";
  if (action.startsWith("platform_payment.")) return "Payments";
  if (action.startsWith("invite.")) return "Invites";
  if (action.startsWith("subscription_plan.")) return "Plans";
  if (
    action.startsWith("employee.") ||
    action.startsWith("employee_document.") ||
    action.startsWith("deployment.")
  ) {
    return "Workforce";
  }
  if (action.startsWith("business_category.")) return "Categories";
  if (action.startsWith("auth.") || action.startsWith("user.")) {
    return "Security";
  }
  return "Other";
}

export function matchesQuickTab(
  category: ActivityCategory,
  tab: ActivityQuickTab,
) {
  if (tab === "all") return true;
  if (tab === "companies") return category === "Companies" || category === "Verification";
  if (tab === "billing") return billingCategories.has(category);
  if (tab === "access") return accessCategories.has(category);
  if (tab === "catalog") return catalogCategories.has(category);
  return true;
}

export function formatActivityDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatRelativeActivityTime(
  value: string,
  now = new Date(),
) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  const diffMs = now.getTime() - date.getTime();
  if (diffMs < 0) return formatActivityDateTime(value);

  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  return formatActivityDateTime(value);
}

export function isWithinTimeRange(
  createdAt: string,
  range: ActivityTimeRange,
  now = new Date(),
) {
  if (range === "all") return true;
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return false;

  if (range === "today") {
    return (
      date.getFullYear() === now.getFullYear() &&
      date.getMonth() === now.getMonth() &&
      date.getDate() === now.getDate()
    );
  }

  const days = range === "7d" ? 7 : 30;
  const from = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  return date >= from && date <= now;
}

function hoursAgo(hours: number) {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

function daysAgo(days: number, hour = 10) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, 15, 0, 0);
  return date.toISOString();
}

export const demoPlatformActivity: PlatformActivityRecord[] = [
  {
    id: "act_01",
    action: "organisation.created",
    title: "Organisation created",
    detail: "Acme Outsourcing by Super Admin",
    category: "Companies",
    organisationId: "org_acme",
    organisationName: "Acme Outsourcing",
    actorName: "Super Admin",
    actorEmail: "admin@workvale.local",
    createdAt: hoursAgo(2),
  },
  {
    id: "act_02",
    action: "platform_payment.marked_successful",
    title: "Payment marked successful",
    detail: "Acme Outsourcing by Super Admin",
    category: "Payments",
    organisationId: "org_acme",
    organisationName: "Acme Outsourcing",
    actorName: "Super Admin",
    actorEmail: "admin@workvale.local",
    createdAt: hoursAgo(3),
  },
  {
    id: "act_03",
    action: "platform_invoice.issued",
    title: "Invoice issued",
    detail: "Northwind Staffing by Super Admin",
    category: "Invoices",
    organisationId: "org_north",
    organisationName: "Northwind Staffing",
    actorName: "Super Admin",
    actorEmail: "admin@workvale.local",
    createdAt: hoursAgo(5),
  },
  {
    id: "act_04",
    action: "invite.accepted",
    title: "Invite accepted",
    detail: "ops@northwind.io joined as Org Owner",
    category: "Invites",
    organisationId: "org_north",
    organisationName: "Northwind Staffing",
    actorName: "Ada Okoro",
    actorEmail: "ops@northwind.io",
    createdAt: hoursAgo(6),
  },
  {
    id: "act_05",
    action: "organisation.subscription.updated",
    title: "Subscription updated",
    detail: "BrightPath Contracts · Updated fields: subscriptionPlan, billingCycle",
    category: "Subscriptions",
    organisationId: "org_bright",
    organisationName: "BrightPath Contracts",
    actorName: "Super Admin",
    actorEmail: "admin@workvale.local",
    createdAt: hoursAgo(9),
  },
  {
    id: "act_06",
    action: "organisation.verification.updated",
    title: "Verification updated",
    detail: "BrightPath Contracts · Status set to pending_review",
    category: "Verification",
    organisationId: "org_bright",
    organisationName: "BrightPath Contracts",
    actorName: "Super Admin",
    actorEmail: "admin@workvale.local",
    createdAt: hoursAgo(11),
  },
  {
    id: "act_07",
    action: "subscription_plan.updated",
    title: "Subscription plan updated",
    detail: "Growth by Super Admin",
    category: "Plans",
    organisationId: null,
    organisationName: null,
    actorName: "Super Admin",
    actorEmail: "admin@workvale.local",
    createdAt: daysAgo(1, 16),
  },
  {
    id: "act_08",
    action: "organisation.suspended",
    title: "Organisation suspended",
    detail: "Harbor Workforce",
    category: "Companies",
    organisationId: "org_harbor",
    organisationName: "Harbor Workforce",
    actorName: "Super Admin",
    actorEmail: "admin@workvale.local",
    createdAt: daysAgo(1, 14),
  },
  {
    id: "act_09",
    action: "platform_payment.refunded",
    title: "Payment refunded",
    detail: "Harbor Workforce by Super Admin",
    category: "Payments",
    organisationId: "org_harbor",
    organisationName: "Harbor Workforce",
    actorName: "Super Admin",
    actorEmail: "admin@workvale.local",
    createdAt: daysAgo(1, 12),
  },
  {
    id: "act_10",
    action: "invite.created",
    title: "Invite created",
    detail: "finance@apex.ng · Org Owner",
    category: "Invites",
    organisationId: "org_apex",
    organisationName: "Apex Facilities",
    actorName: "Super Admin",
    actorEmail: "admin@workvale.local",
    createdAt: daysAgo(2, 11),
  },
  {
    id: "act_11",
    action: "business_category.created",
    title: "Business category created",
    detail: "Facilities Management by Super Admin",
    category: "Categories",
    organisationId: null,
    organisationName: null,
    actorName: "Super Admin",
    actorEmail: "admin@workvale.local",
    createdAt: daysAgo(2, 9),
  },
  {
    id: "act_12",
    action: "employee.created",
    title: "Employee created",
    detail: "Acme Outsourcing by Super Admin",
    category: "Workforce",
    organisationId: "org_acme",
    organisationName: "Acme Outsourcing",
    actorName: "Super Admin",
    actorEmail: "admin@workvale.local",
    createdAt: daysAgo(3, 15),
  },
  {
    id: "act_13",
    action: "platform_invoice.voided",
    title: "Invoice voided",
    detail: "Harbor Workforce by Super Admin",
    category: "Invoices",
    organisationId: "org_harbor",
    organisationName: "Harbor Workforce",
    actorName: "Super Admin",
    actorEmail: "admin@workvale.local",
    createdAt: daysAgo(4, 13),
  },
  {
    id: "act_14",
    action: "auth.login",
    title: "Admin signed in",
    detail: "admin@workvale.local",
    category: "Security",
    organisationId: null,
    organisationName: null,
    actorName: "Super Admin",
    actorEmail: "admin@workvale.local",
    createdAt: daysAgo(4, 8),
  },
  {
    id: "act_15",
    action: "organisation.published",
    title: "Organisation published",
    detail: "Northwind Staffing",
    category: "Companies",
    organisationId: "org_north",
    organisationName: "Northwind Staffing",
    actorName: "Super Admin",
    actorEmail: "admin@workvale.local",
    createdAt: daysAgo(5, 17),
  },
  {
    id: "act_16",
    action: "platform_invoice.reminder_sent",
    title: "Invoice reminder sent",
    detail: "BrightPath Contracts by Super Admin",
    category: "Invoices",
    organisationId: "org_bright",
    organisationName: "BrightPath Contracts",
    actorName: "Super Admin",
    actorEmail: "admin@workvale.local",
    createdAt: daysAgo(6, 10),
  },
  {
    id: "act_17",
    action: "subscription_plan.created",
    title: "Subscription plan created",
    detail: "Professional by Super Admin",
    category: "Plans",
    organisationId: null,
    organisationName: null,
    actorName: "Super Admin",
    actorEmail: "admin@workvale.local",
    createdAt: daysAgo(8, 12),
  },
  {
    id: "act_18",
    action: "organisation.activated",
    title: "Organisation activated",
    detail: "Acme Outsourcing",
    category: "Companies",
    organisationId: "org_acme",
    organisationName: "Acme Outsourcing",
    actorName: "Super Admin",
    actorEmail: "admin@workvale.local",
    createdAt: daysAgo(10, 9),
  },
  {
    id: "act_19",
    action: "platform_payment.created",
    title: "Payment created",
    detail: "Northwind Staffing by Super Admin",
    category: "Payments",
    organisationId: "org_north",
    organisationName: "Northwind Staffing",
    actorName: "Super Admin",
    actorEmail: "admin@workvale.local",
    createdAt: daysAgo(12, 14),
  },
  {
    id: "act_20",
    action: "invite.resent",
    title: "Invite resent",
    detail: "admin@brightpath.co · Org Owner",
    category: "Invites",
    organisationId: "org_bright",
    organisationName: "BrightPath Contracts",
    actorName: "Super Admin",
    actorEmail: "admin@workvale.local",
    createdAt: daysAgo(14, 11),
  },
];

export function getActivityStats(
  items: PlatformActivityRecord[],
  now = new Date(),
) {
  const today = items.filter((item) =>
    isWithinTimeRange(item.createdAt, "today", now),
  ).length;
  const week = items.filter((item) =>
    isWithinTimeRange(item.createdAt, "7d", now),
  ).length;
  const companies = new Set(
    items
      .map((item) => item.organisationId)
      .filter((id): id is string => Boolean(id)),
  ).size;
  const actors = new Set(
    items
      .map((item) => item.actorEmail || item.actorName)
      .filter((value): value is string => Boolean(value)),
  ).size;

  return { total: items.length, today, week, companies, actors };
}
