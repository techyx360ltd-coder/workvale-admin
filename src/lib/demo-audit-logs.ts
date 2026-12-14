export type AuditDomain =
  | "Auth"
  | "Access"
  | "Companies"
  | "Billing"
  | "Workforce"
  | "Settings"
  | "Support"
  | "System";

export type AuditOutcome = "success" | "denied" | "failure";

export type AuditActorKind = "platform" | "tenant" | "system";

export type AuditTimeRange = "today" | "7d" | "30d" | "all";

export type AuditQuickTab = "all" | "security" | "mutations" | "denied" | "system";

export type AuditLogRecord = {
  id: string;
  action: string;
  title: string;
  summary: string;
  domain: AuditDomain;
  outcome: AuditOutcome;
  actorKind: AuditActorKind;
  actorName: string;
  actorEmail: string | null;
  actorRole: string;
  organisationId: string | null;
  organisationName: string | null;
  entityType: string;
  entityId: string;
  ip: string | null;
  userAgent: string | null;
  metadata: Record<string, string>;
  createdAt: string;
};

export const auditQuickTabs: { value: AuditQuickTab; label: string }[] = [
  { value: "all", label: "All events" },
  { value: "security", label: "Security" },
  { value: "mutations", label: "Mutations" },
  { value: "denied", label: "Denied / failed" },
  { value: "system", label: "System" },
];

export const auditDomainOptions: { value: AuditDomain | "all"; label: string }[] =
  [
    { value: "all", label: "All domains" },
    { value: "Auth", label: "Auth" },
    { value: "Access", label: "Access" },
    { value: "Companies", label: "Companies" },
    { value: "Billing", label: "Billing" },
    { value: "Workforce", label: "Workforce" },
    { value: "Settings", label: "Settings" },
    { value: "Support", label: "Support" },
    { value: "System", label: "System" },
  ];

export const auditOutcomeOptions: {
  value: AuditOutcome | "all";
  label: string;
}[] = [
  { value: "all", label: "All outcomes" },
  { value: "success", label: "Success" },
  { value: "denied", label: "Denied" },
  { value: "failure", label: "Failure" },
];

export const auditTimeRangeOptions: {
  value: AuditTimeRange;
  label: string;
}[] = [
  { value: "today", label: "Today" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "all", label: "All time" },
];

const securityDomains = new Set<AuditDomain>(["Auth", "Access"]);

const mutationPrefixes = [
  "created",
  "updated",
  "deleted",
  "issued",
  "revoked",
  "approved",
  "rejected",
  "exported",
  "impersonat",
];

export function matchesAuditQuickTab(row: AuditLogRecord, tab: AuditQuickTab) {
  if (tab === "all") return true;
  if (tab === "security") return securityDomains.has(row.domain);
  if (tab === "denied") return row.outcome !== "success";
  if (tab === "system") return row.actorKind === "system";
  if (tab === "mutations") {
    return mutationPrefixes.some((part) => row.action.includes(part));
  }
  return true;
}

export function isWithinAuditTimeRange(
  createdAt: string,
  range: AuditTimeRange,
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

export function formatAuditDateTime(value: string) {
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

export function formatRelativeAuditTime(value: string, now = new Date()) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const diffMs = now.getTime() - date.getTime();
  if (diffMs < 0) return formatAuditDateTime(value);

  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatAuditDateTime(value);
}

export function getAuditStats(rows: AuditLogRecord[], now = new Date()) {
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);

  return {
    today: rows.filter((row) => new Date(row.createdAt) >= startOfToday).length,
    security: rows.filter((row) => securityDomains.has(row.domain)).length,
    denied: rows.filter((row) => row.outcome !== "success").length,
    actors: new Set(rows.map((row) => row.actorEmail ?? row.actorName)).size,
  };
}

function hoursAgo(hours: number) {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

function daysAgo(days: number, hour = 10) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, 20, 0, 0);
  return date.toISOString();
}

const chromeWin =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0";
const safariMac =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) Safari/605.1.15";

export const demoAuditLogs: AuditLogRecord[] = [
  {
    id: "aud_01",
    action: "auth.login.success",
    title: "Platform sign-in",
    summary: "Super Admin signed in from Lagos.",
    domain: "Auth",
    outcome: "success",
    actorKind: "platform",
    actorName: "Platform Admin",
    actorEmail: "admin@workvale.local",
    actorRole: "Super Admin",
    organisationId: null,
    organisationName: null,
    entityType: "user",
    entityId: "usr_admin",
    ip: "102.89.23.14",
    userAgent: chromeWin,
    metadata: { method: "password+totp", device: "Chrome · Windows" },
    createdAt: hoursAgo(0.2),
  },
  {
    id: "aud_02",
    action: "auth.mfa.challenge",
    title: "MFA challenge completed",
    summary: "TOTP verified for Super Admin.",
    domain: "Auth",
    outcome: "success",
    actorKind: "platform",
    actorName: "Platform Admin",
    actorEmail: "admin@workvale.local",
    actorRole: "Super Admin",
    organisationId: null,
    organisationName: null,
    entityType: "user",
    entityId: "usr_admin",
    ip: "102.89.23.14",
    userAgent: chromeWin,
    metadata: { factor: "totp" },
    createdAt: hoursAgo(0.21),
  },
  {
    id: "aud_03",
    action: "auth.login.denied",
    title: "Sign-in denied",
    summary: "Five failed password attempts for ada.obi@workvale.local.",
    domain: "Auth",
    outcome: "denied",
    actorKind: "platform",
    actorName: "Ada Obi",
    actorEmail: "ada.obi@workvale.local",
    actorRole: "Platform Operator",
    organisationId: null,
    organisationName: null,
    entityType: "user",
    entityId: "usr_ada",
    ip: "41.190.2.88",
    userAgent: safariMac,
    metadata: { reason: "lockout_threshold", attempts: "5" },
    createdAt: hoursAgo(1),
  },
  {
    id: "aud_04",
    action: "user.role.updated",
    title: "Staff role changed",
    summary: "Chidi Okeke assigned Support.",
    domain: "Access",
    outcome: "success",
    actorKind: "platform",
    actorName: "Platform Admin",
    actorEmail: "admin@workvale.local",
    actorRole: "Super Admin",
    organisationId: null,
    organisationName: null,
    entityType: "user",
    entityId: "usr_chidi",
    ip: "102.89.23.14",
    userAgent: chromeWin,
    metadata: { from: "Platform Operator", to: "Support" },
    createdAt: hoursAgo(2),
  },
  {
    id: "aud_05",
    action: "session.revoked",
    title: "Session revoked",
    summary: "Ada Obi session on Safari · macOS ended remotely.",
    domain: "Auth",
    outcome: "success",
    actorKind: "platform",
    actorName: "Platform Admin",
    actorEmail: "admin@workvale.local",
    actorRole: "Super Admin",
    organisationId: null,
    organisationName: null,
    entityType: "session",
    entityId: "sess-2",
    ip: "102.89.23.14",
    userAgent: chromeWin,
    metadata: { targetUser: "ada.obi@workvale.local" },
    createdAt: hoursAgo(2.4),
  },
  {
    id: "aud_06",
    action: "organisation.verification.updated",
    title: "Verification approved",
    summary: "Global Talent Solutions marked verified.",
    domain: "Companies",
    outcome: "success",
    actorKind: "platform",
    actorName: "Platform Admin",
    actorEmail: "admin@workvale.local",
    actorRole: "Super Admin",
    organisationId: "c1",
    organisationName: "Global Talent Solutions",
    entityType: "organisation",
    entityId: "c1",
    ip: "102.89.23.14",
    userAgent: chromeWin,
    metadata: { from: "pending_review", to: "verified" },
    createdAt: hoursAgo(4),
  },
  {
    id: "aud_07",
    action: "organisation.subscription.updated",
    title: "Plan changed",
    summary: "Northwind Staffing moved to Growth (annual).",
    domain: "Billing",
    outcome: "success",
    actorKind: "platform",
    actorName: "Ada Obi",
    actorEmail: "ada.obi@workvale.local",
    actorRole: "Platform Operator",
    organisationId: "org_north",
    organisationName: "Northwind Staffing",
    entityType: "organisation",
    entityId: "org_north",
    ip: "105.112.8.41",
    userAgent: safariMac,
    metadata: { plan: "growth", cycle: "annual" },
    createdAt: hoursAgo(6),
  },
  {
    id: "aud_08",
    action: "platform_invoice.issued",
    title: "Invoice issued",
    summary: "INV-2048 issued to BrightPath Contracts.",
    domain: "Billing",
    outcome: "success",
    actorKind: "system",
    actorName: "Billing worker",
    actorEmail: null,
    actorRole: "System",
    organisationId: "org_bright",
    organisationName: "BrightPath Contracts",
    entityType: "platform_invoice",
    entityId: "inv_2048",
    ip: null,
    userAgent: null,
    metadata: { amount: "NGN 480,000", period: "Dec 2026" },
    createdAt: hoursAgo(8),
  },
  {
    id: "aud_09",
    action: "employee.pii.viewed",
    title: "Staff PII viewed",
    summary: "Support viewed NIN on employee file (reason recorded).",
    domain: "Workforce",
    outcome: "success",
    actorKind: "platform",
    actorName: "Chidi Okeke",
    actorEmail: "chidi.okeke@workvale.local",
    actorRole: "Support",
    organisationId: "c1",
    organisationName: "Global Talent Solutions",
    entityType: "employee",
    entityId: "emp_884",
    ip: "197.210.53.9",
    userAgent: chromeWin,
    metadata: {
      reason: "Ticket #4821 — payroll mismatch",
      fields: "national_id, bank_account_last4",
    },
    createdAt: hoursAgo(9),
  },
  {
    id: "aud_10",
    action: "organisations.export",
    title: "Companies exported",
    summary: "CSV export of 248 companies.",
    domain: "Companies",
    outcome: "success",
    actorKind: "platform",
    actorName: "Platform Admin",
    actorEmail: "admin@workvale.local",
    actorRole: "Super Admin",
    organisationId: null,
    organisationName: null,
    entityType: "export",
    entityId: "exp_companies_13",
    ip: "102.89.23.14",
    userAgent: chromeWin,
    metadata: { format: "csv", count: "248" },
    createdAt: hoursAgo(11),
  },
  {
    id: "aud_11",
    action: "invite.created",
    title: "Owner invite sent",
    summary: "Invite to ops@northwind.io as Org Owner.",
    domain: "Access",
    outcome: "success",
    actorKind: "platform",
    actorName: "Ada Obi",
    actorEmail: "ada.obi@workvale.local",
    actorRole: "Platform Operator",
    organisationId: "org_north",
    organisationName: "Northwind Staffing",
    entityType: "invite",
    entityId: "inv_ops_north",
    ip: "105.112.8.41",
    userAgent: safariMac,
    metadata: { role: "org_owner" },
    createdAt: daysAgo(1, 15),
  },
  {
    id: "aud_12",
    action: "support_ticket.assigned",
    title: "Ticket assigned",
    summary: "Ticket #4821 assigned to Chidi Okeke.",
    domain: "Support",
    outcome: "success",
    actorKind: "platform",
    actorName: "Platform Admin",
    actorEmail: "admin@workvale.local",
    actorRole: "Super Admin",
    organisationId: "c1",
    organisationName: "Global Talent Solutions",
    entityType: "support_ticket",
    entityId: "tkt_4821",
    ip: "102.89.23.14",
    userAgent: chromeWin,
    metadata: { priority: "urgent" },
    createdAt: daysAgo(1, 11),
  },
  {
    id: "aud_13",
    action: "settings.security.updated",
    title: "Security policy updated",
    summary: "Idle timeout set to 30 minutes.",
    domain: "Settings",
    outcome: "success",
    actorKind: "platform",
    actorName: "Platform Admin",
    actorEmail: "admin@workvale.local",
    actorRole: "Super Admin",
    organisationId: null,
    organisationName: null,
    entityType: "platform_settings",
    entityId: "security",
    ip: "102.89.23.14",
    userAgent: chromeWin,
    metadata: { idleTimeoutMinutes: "30", mfaPayroll: "true" },
    createdAt: daysAgo(2, 9),
  },
  {
    id: "aud_14",
    action: "auth.impersonation.denied",
    title: "Impersonation blocked",
    summary: "Support attempted to impersonate an org owner.",
    domain: "Access",
    outcome: "denied",
    actorKind: "platform",
    actorName: "Chidi Okeke",
    actorEmail: "chidi.okeke@workvale.local",
    actorRole: "Support",
    organisationId: "org_bright",
    organisationName: "BrightPath Contracts",
    entityType: "organisation",
    entityId: "org_bright",
    ip: "197.210.53.9",
    userAgent: chromeWin,
    metadata: { reason: "missing_permission", permission: "tenancy.impersonate" },
    createdAt: daysAgo(2, 14),
  },
  {
    id: "aud_15",
    action: "webhook.delivery.failed",
    title: "Webhook delivery failed",
    summary: "Payroll.paid event to BrightPath returned 502.",
    domain: "System",
    outcome: "failure",
    actorKind: "system",
    actorName: "Webhook dispatcher",
    actorEmail: null,
    actorRole: "System",
    organisationId: "org_bright",
    organisationName: "BrightPath Contracts",
    entityType: "webhook_delivery",
    entityId: "whd_991",
    ip: null,
    userAgent: null,
    metadata: { status: "502", attempts: "3", event: "payroll.paid" },
    createdAt: daysAgo(3, 8),
  },
  {
    id: "aud_16",
    action: "announcement.published",
    title: "Announcement published",
    summary: "December billing window notice sent to all orgs.",
    domain: "Settings",
    outcome: "success",
    actorKind: "platform",
    actorName: "Ada Obi",
    actorEmail: "ada.obi@workvale.local",
    actorRole: "Platform Operator",
    organisationId: null,
    organisationName: null,
    entityType: "announcement",
    entityId: "ann_dec_billing",
    ip: "105.112.8.41",
    userAgent: safariMac,
    metadata: { audience: "all_companies" },
    createdAt: daysAgo(4, 12),
  },
  {
    id: "aud_17",
    action: "payroll.run.approved",
    title: "Payroll run approved",
    summary: "November run locked for Global Talent Solutions.",
    domain: "Workforce",
    outcome: "success",
    actorKind: "tenant",
    actorName: "Funke Adeyemi",
    actorEmail: "funke@globaltalent.com",
    actorRole: "Payroll Officer",
    organisationId: "c1",
    organisationName: "Global Talent Solutions",
    entityType: "payroll_run",
    entityId: "pr_2026_11",
    ip: "105.112.22.4",
    userAgent: chromeWin,
    metadata: { employees: "1250", period: "2026-11" },
    createdAt: daysAgo(5, 16),
  },
  {
    id: "aud_18",
    action: "auth.password.reset",
    title: "Password reset",
    summary: "Password reset completed for Funke Adeyemi.",
    domain: "Auth",
    outcome: "success",
    actorKind: "tenant",
    actorName: "Funke Adeyemi",
    actorEmail: "funke@globaltalent.com",
    actorRole: "Payroll Officer",
    organisationId: "c1",
    organisationName: "Global Talent Solutions",
    entityType: "user",
    entityId: "usr_funke",
    ip: "105.112.22.4",
    userAgent: chromeWin,
    metadata: { channel: "email" },
    createdAt: daysAgo(6, 18),
  },
];

export function auditLogsToCsv(rows: AuditLogRecord[]) {
  const header = [
    "id",
    "createdAt",
    "action",
    "title",
    "domain",
    "outcome",
    "actorName",
    "actorEmail",
    "actorRole",
    "organisationName",
    "entityType",
    "entityId",
    "ip",
    "summary",
  ];

  const escape = (value: string) => `"${value.replaceAll('"', '""')}"`;

  const lines = rows.map((row) =>
    [
      row.id,
      row.createdAt,
      row.action,
      row.title,
      row.domain,
      row.outcome,
      row.actorName,
      row.actorEmail ?? "",
      row.actorRole,
      row.organisationName ?? "",
      row.entityType,
      row.entityId,
      row.ip ?? "",
      row.summary,
    ]
      .map(escape)
      .join(","),
  );

  return [header.join(","), ...lines].join("\n");
}
