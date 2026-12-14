import type {
  ApiAnnouncement,
  ApiAnnouncementAudience,
  ApiAnnouncementChannel,
  ApiAnnouncementPriority,
  ApiAnnouncementStatus,
} from "@/lib/api";

export type AnnouncementStatus =
  | "Draft"
  | "Scheduled"
  | "Published"
  | "Archived";

export type AnnouncementPriority = "Info" | "Important" | "Critical";

export type AnnouncementAudience =
  | "All companies"
  | "Active companies"
  | "Trial companies"
  | "Past due companies"
  | "Custom";

export type AnnouncementChannel = "In-app" | "Email" | "In-app + Email";

const STATUS_TO_API: Record<AnnouncementStatus, ApiAnnouncementStatus> = {
  Draft: "draft",
  Scheduled: "scheduled",
  Published: "published",
  Archived: "archived",
};

const STATUS_FROM_API: Record<ApiAnnouncementStatus, AnnouncementStatus> = {
  draft: "Draft",
  scheduled: "Scheduled",
  published: "Published",
  archived: "Archived",
};

const PRIORITY_TO_API: Record<AnnouncementPriority, ApiAnnouncementPriority> = {
  Info: "info",
  Important: "important",
  Critical: "critical",
};

const PRIORITY_FROM_API: Record<ApiAnnouncementPriority, AnnouncementPriority> =
  {
    info: "Info",
    important: "Important",
    critical: "Critical",
  };

const AUDIENCE_TO_API: Record<AnnouncementAudience, ApiAnnouncementAudience> = {
  "All companies": "all_companies",
  "Active companies": "active_companies",
  "Trial companies": "trial_companies",
  "Past due companies": "past_due_companies",
  Custom: "custom",
};

const AUDIENCE_FROM_API: Record<
  ApiAnnouncementAudience,
  AnnouncementAudience
> = {
  all_companies: "All companies",
  active_companies: "Active companies",
  trial_companies: "Trial companies",
  past_due_companies: "Past due companies",
  custom: "Custom",
};

const CHANNEL_TO_API: Record<AnnouncementChannel, ApiAnnouncementChannel> = {
  "In-app": "in_app",
  Email: "email",
  "In-app + Email": "in_app_and_email",
};

const CHANNEL_FROM_API: Record<ApiAnnouncementChannel, AnnouncementChannel> = {
  in_app: "In-app",
  email: "Email",
  in_app_and_email: "In-app + Email",
};

export function toApiAnnouncementStatus(status: AnnouncementStatus) {
  return STATUS_TO_API[status];
}

export function toApiAnnouncementPriority(priority: AnnouncementPriority) {
  return PRIORITY_TO_API[priority];
}

export function toApiAnnouncementAudience(audience: AnnouncementAudience) {
  return AUDIENCE_TO_API[audience];
}

export function toApiAnnouncementChannel(channel: AnnouncementChannel) {
  return CHANNEL_TO_API[channel];
}

export type AnnouncementQuickTab =
  | "all"
  | "published"
  | "scheduled"
  | "drafts"
  | "archived";

export type AnnouncementRecord = {
  id: string;
  title: string;
  summary: string;
  body: string;
  status: AnnouncementStatus;
  priority: AnnouncementPriority;
  audience: AnnouncementAudience;
  targetCompanyId: string | null;
  targetCompanyName: string | null;
  channel: AnnouncementChannel;
  authorName: string;
  createdAt: string;
  createdAtIso: string;
  updatedAt: string;
  publishAt: string | null;
  publishAtIso: string | null;
  expiresAt: string | null;
  expiresAtIso: string | null;
};

export const announcementQuickTabs: {
  id: AnnouncementQuickTab;
  label: string;
}[] = [
  { id: "all", label: "All" },
  { id: "published", label: "Published" },
  { id: "scheduled", label: "Scheduled" },
  { id: "drafts", label: "Drafts" },
  { id: "archived", label: "Archived" },
];

export const announcementStatusOptions: AnnouncementStatus[] = [
  "Draft",
  "Scheduled",
  "Published",
  "Archived",
];

export const announcementPriorityOptions: AnnouncementPriority[] = [
  "Info",
  "Important",
  "Critical",
];

export const announcementAudienceOptions: AnnouncementAudience[] = [
  "All companies",
  "Active companies",
  "Trial companies",
  "Past due companies",
  "Custom",
];

export function formatAnnouncementAudience(item: AnnouncementRecord) {
  if (item.audience === "Custom" && item.targetCompanyName) {
    return item.targetCompanyName;
  }
  return item.audience;
}

export const announcementChannelOptions: AnnouncementChannel[] = [
  "In-app",
  "Email",
  "In-app + Email",
];

function formatDisplayDate(iso: string | null) {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDisplayDateTime(iso: string | null) {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function makeAnnouncement(
  input: Omit<
    AnnouncementRecord,
    | "createdAt"
    | "updatedAt"
    | "publishAt"
    | "expiresAt"
    | "createdAtIso"
    | "publishAtIso"
    | "expiresAtIso"
    | "targetCompanyId"
    | "targetCompanyName"
  > & {
    createdAtIso: string;
    updatedAtIso: string;
    publishAtIso?: string | null;
    expiresAtIso?: string | null;
    targetCompanyId?: string | null;
    targetCompanyName?: string | null;
  },
): AnnouncementRecord {
  return {
    id: input.id,
    title: input.title,
    summary: input.summary,
    body: input.body,
    status: input.status,
    priority: input.priority,
    audience: input.audience,
    targetCompanyId: input.targetCompanyId ?? null,
    targetCompanyName: input.targetCompanyName ?? null,
    channel: input.channel,
    authorName: input.authorName,
    createdAtIso: input.createdAtIso,
    createdAt: formatDisplayDate(input.createdAtIso) ?? "—",
    updatedAt: formatDisplayDateTime(input.updatedAtIso) ?? "—",
    publishAtIso: input.publishAtIso ?? null,
    publishAt: formatDisplayDateTime(input.publishAtIso ?? null),
    expiresAtIso: input.expiresAtIso ?? null,
    expiresAt: formatDisplayDate(input.expiresAtIso ?? null),
  };
}

export const demoAnnouncements: AnnouncementRecord[] = [
  makeAnnouncement({
    id: "ann_01",
    title: "Scheduled maintenance — Sunday 21 Dec",
    summary:
      "Platform billing and invoice actions will pause for 90 minutes overnight.",
    body: "Workvale will run infrastructure maintenance on Sunday 21 Dec from 01:00–02:30 WAT. Company dashboards stay readable, but invoice issue/pay and payment retries will be temporarily unavailable. No action is required from company admins.",
    status: "Scheduled",
    priority: "Important",
    audience: "All companies",
    channel: "In-app + Email",
    authorName: "Super Admin",
    createdAtIso: "2026-12-10T09:20:00.000Z",
    updatedAtIso: "2026-12-12T14:10:00.000Z",
    publishAtIso: "2026-12-18T08:00:00.000Z",
    expiresAtIso: "2026-12-22T00:00:00.000Z",
  }),
  makeAnnouncement({
    id: "ann_02",
    title: "New Growth plan allowance live",
    summary:
      "Growth subscriptions now include 250 employee seats by default.",
    body: "We have updated the Growth plan allowance to 250 managed employees. Existing Growth companies receive the increase automatically on their next billing cycle. Review Company Subscriptions if you need to communicate seat changes to a specific account.",
    status: "Published",
    priority: "Info",
    audience: "Active companies",
    channel: "In-app",
    authorName: "Super Admin",
    createdAtIso: "2026-12-08T11:00:00.000Z",
    updatedAtIso: "2026-12-09T16:40:00.000Z",
    publishAtIso: "2026-12-09T08:00:00.000Z",
    expiresAtIso: "2027-01-09T00:00:00.000Z",
  }),
  makeAnnouncement({
    id: "ann_03",
    title: "Action required: past-due invoices",
    summary:
      "Companies with overdue platform invoices risk suspension after 7 days.",
    body: "Accounts with past-due platform invoices should settle outstanding balances within 7 days to avoid temporary suspension. Finance contacts can pay from the company billing portal or request a bank-transfer reconciliation through Support.",
    status: "Published",
    priority: "Critical",
    audience: "Past due companies",
    channel: "In-app + Email",
    authorName: "Super Admin",
    createdAtIso: "2026-12-05T08:30:00.000Z",
    updatedAtIso: "2026-12-06T10:15:00.000Z",
    publishAtIso: "2026-12-06T07:00:00.000Z",
    expiresAtIso: "2026-12-20T00:00:00.000Z",
  }),
  makeAnnouncement({
    id: "ann_04",
    title: "Trial conversion tips for December",
    summary:
      "Guidance for companies approaching the end of their Workvale trial.",
    body: "Trial companies converting this month can unlock annual billing discounts before 31 Dec. Share the Growth and Professional comparison sheet with owners who still need help choosing a plan.",
    status: "Draft",
    priority: "Info",
    audience: "Trial companies",
    channel: "Email",
    authorName: "Super Admin",
    createdAtIso: "2026-12-11T13:45:00.000Z",
    updatedAtIso: "2026-12-12T09:05:00.000Z",
    publishAtIso: null,
    expiresAtIso: null,
  }),
  makeAnnouncement({
    id: "ann_05",
    title: "Verification document checklist updated",
    summary:
      "CAC and utility bill requirements are clarified for new submissions.",
    body: "Company Verification now expects a clearer CAC extract and a utility bill dated within 90 days. Rejections issued before this update are not affected. Use the verification queue to request additional information where needed.",
    status: "Published",
    priority: "Important",
    audience: "All companies",
    channel: "In-app",
    authorName: "Super Admin",
    createdAtIso: "2026-11-28T10:00:00.000Z",
    updatedAtIso: "2026-11-29T12:20:00.000Z",
    publishAtIso: "2026-11-29T09:00:00.000Z",
    expiresAtIso: "2026-12-29T00:00:00.000Z",
  }),
  makeAnnouncement({
    id: "ann_06",
    title: "Holiday support hours",
    summary: "Support coverage changes for the Christmas and New Year period.",
    body: "Live chat and ticket response windows will run 10:00–16:00 WAT from 24 Dec through 2 Jan. Critical billing incidents remain covered through the on-call rota.",
    status: "Archived",
    priority: "Info",
    audience: "All companies",
    channel: "In-app + Email",
    authorName: "Super Admin",
    createdAtIso: "2025-12-15T09:00:00.000Z",
    updatedAtIso: "2026-01-05T11:00:00.000Z",
    publishAtIso: "2025-12-18T08:00:00.000Z",
    expiresAtIso: "2026-01-03T00:00:00.000Z",
  }),
  makeAnnouncement({
    id: "ann_07",
    title: "Paystack settlement delay notice",
    summary:
      "Temporary delay expected for card settlements processed this weekend.",
    body: "Card settlements routed through Paystack may take an extra business day to reflect on platform invoices. Bank transfers are unaffected. We will clear the notice once settlement timing returns to normal.",
    status: "Scheduled",
    priority: "Important",
    audience: "Active companies",
    channel: "In-app",
    authorName: "Super Admin",
    createdAtIso: "2026-12-12T15:30:00.000Z",
    updatedAtIso: "2026-12-12T15:30:00.000Z",
    publishAtIso: "2026-12-14T07:00:00.000Z",
    expiresAtIso: "2026-12-17T00:00:00.000Z",
  }),
  makeAnnouncement({
    id: "ann_08",
    title: "Employee roster import improvements",
    summary: "CSV import now validates phone numbers and state codes earlier.",
    body: "Workforce CSV imports surface phone and Nigerian state validation errors before the final commit step. Re-download the sample template from the company employee tools if you still use an older sheet.",
    status: "Draft",
    priority: "Info",
    audience: "Active companies",
    channel: "In-app",
    authorName: "Super Admin",
    createdAtIso: "2026-12-13T08:10:00.000Z",
    updatedAtIso: "2026-12-13T08:10:00.000Z",
    publishAtIso: null,
    expiresAtIso: null,
  }),
];

export function getAnnouncementStats(items: AnnouncementRecord[]) {
  return {
    total: items.length,
    published: items.filter((item) => item.status === "Published").length,
    scheduled: items.filter((item) => item.status === "Scheduled").length,
    drafts: items.filter((item) => item.status === "Draft").length,
  };
}

export function createAnnouncementId() {
  return `ann_${Math.random().toString(36).slice(2, 9)}`;
}

export function buildAnnouncementRecord(input: {
  id?: string;
  title: string;
  summary: string;
  body: string;
  status: AnnouncementStatus;
  priority: AnnouncementPriority;
  audience: AnnouncementAudience;
  targetCompanyId?: string | null;
  targetCompanyName?: string | null;
  channel: AnnouncementChannel;
  authorName?: string;
  publishAtIso?: string | null;
  expiresAtIso?: string | null;
  createdAtIso?: string;
}): AnnouncementRecord {
  const now = new Date().toISOString();
  const isCustom = input.audience === "Custom";
  return makeAnnouncement({
    id: input.id ?? createAnnouncementId(),
    title: input.title,
    summary: input.summary,
    body: input.body,
    status: input.status,
    priority: input.priority,
    audience: input.audience,
    targetCompanyId: isCustom ? (input.targetCompanyId ?? null) : null,
    targetCompanyName: isCustom ? (input.targetCompanyName ?? null) : null,
    channel: input.channel,
    authorName: input.authorName ?? "Super Admin",
    createdAtIso: input.createdAtIso ?? now,
    updatedAtIso: now,
    publishAtIso: input.publishAtIso ?? null,
    expiresAtIso: input.expiresAtIso ?? null,
  });
}

export function mapApiAnnouncement(item: ApiAnnouncement): AnnouncementRecord {
  return makeAnnouncement({
    id: item.id,
    title: item.title,
    summary: item.summary,
    body: item.body,
    status: STATUS_FROM_API[item.status],
    priority: PRIORITY_FROM_API[item.priority],
    audience: AUDIENCE_FROM_API[item.audience],
    targetCompanyId: item.targetOrganisationId,
    targetCompanyName: item.targetOrganisationName,
    channel: CHANNEL_FROM_API[item.channel],
    authorName: item.authorName ?? "Super Admin",
    createdAtIso: item.createdAt,
    updatedAtIso: item.updatedAt,
    publishAtIso: item.publishAt,
    expiresAtIso: item.expiresAt,
  });
}
