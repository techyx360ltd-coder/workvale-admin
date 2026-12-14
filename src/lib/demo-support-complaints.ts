import type {
  ApiSupportTicket,
  ApiSupportTicketCategory,
  ApiSupportTicketPriority,
  ApiSupportTicketStatus,
  ApiSupportTicketType,
} from "@/lib/api";

export type SupportTicketType = "Support" | "Complaint";

export type SupportTicketStatus =
  | "Open"
  | "In progress"
  | "Waiting on company"
  | "Resolved"
  | "Closed";

export type SupportTicketPriority = "Low" | "Medium" | "High" | "Urgent";

export type SupportTicketCategory =
  | "Billing"
  | "Access"
  | "Verification"
  | "Technical"
  | "Account"
  | "Other";

export type SupportQuickTab =
  | "all"
  | "support"
  | "complaints"
  | "open"
  | "urgent";

export type SupportNoteAttachment = {
  fileName: string;
  mimeType: string | null;
  fileSize: number | null;
  downloadPath: string;
};

export type SupportNote = {
  id: string;
  authorName: string;
  body: string;
  createdAt: string;
  internal: boolean;
  fromCompany: boolean;
  attachment: SupportNoteAttachment | null;
};

export type SupportTicketRecord = {
  id: string;
  reference: string;
  type: SupportTicketType;
  subject: string;
  description: string;
  status: SupportTicketStatus;
  priority: SupportTicketPriority;
  category: SupportTicketCategory;
  companyId: string;
  companyName: string;
  companyInitials: string;
  companyAccent: string;
  requesterName: string;
  requesterEmail: string;
  assigneeUserId: string | null;
  assigneeName: string | null;
  createdAt: string;
  createdAtIso: string;
  updatedAt: string;
  updatedAtIso: string;
  notes: SupportNote[];
};

export const supportQuickTabs: { id: SupportQuickTab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "support", label: "Support" },
  { id: "complaints", label: "Complaints" },
  { id: "open", label: "Open queue" },
  { id: "urgent", label: "Urgent" },
];

export const supportStatusOptions: SupportTicketStatus[] = [
  "Open",
  "In progress",
  "Waiting on company",
  "Resolved",
  "Closed",
];

export const supportPriorityOptions: SupportTicketPriority[] = [
  "Low",
  "Medium",
  "High",
  "Urgent",
];

export const supportCategoryOptions: SupportTicketCategory[] = [
  "Billing",
  "Access",
  "Verification",
  "Technical",
  "Account",
  "Other",
];

export const supportTypeOptions: SupportTicketType[] = [
  "Support",
  "Complaint",
];

const TYPE_TO_API: Record<SupportTicketType, ApiSupportTicketType> = {
  Support: "support",
  Complaint: "complaint",
};

const TYPE_FROM_API: Record<ApiSupportTicketType, SupportTicketType> = {
  support: "Support",
  complaint: "Complaint",
};

const STATUS_TO_API: Record<SupportTicketStatus, ApiSupportTicketStatus> = {
  Open: "open",
  "In progress": "in_progress",
  "Waiting on company": "waiting_on_company",
  Resolved: "resolved",
  Closed: "closed",
};

const STATUS_FROM_API: Record<ApiSupportTicketStatus, SupportTicketStatus> = {
  open: "Open",
  in_progress: "In progress",
  waiting_on_company: "Waiting on company",
  resolved: "Resolved",
  closed: "Closed",
};

const PRIORITY_TO_API: Record<SupportTicketPriority, ApiSupportTicketPriority> =
  {
    Low: "low",
    Medium: "medium",
    High: "high",
    Urgent: "urgent",
  };

const PRIORITY_FROM_API: Record<
  ApiSupportTicketPriority,
  SupportTicketPriority
> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

const CATEGORY_TO_API: Record<SupportTicketCategory, ApiSupportTicketCategory> =
  {
    Billing: "billing",
    Access: "access",
    Verification: "verification",
    Technical: "technical",
    Account: "account",
    Other: "other",
  };

const CATEGORY_FROM_API: Record<
  ApiSupportTicketCategory,
  SupportTicketCategory
> = {
  billing: "Billing",
  access: "Access",
  verification: "Verification",
  technical: "Technical",
  account: "Account",
  other: "Other",
};

export function toApiSupportTicketType(type: SupportTicketType) {
  return TYPE_TO_API[type];
}

export function toApiSupportTicketStatus(status: SupportTicketStatus) {
  return STATUS_TO_API[status];
}

export function toApiSupportTicketPriority(priority: SupportTicketPriority) {
  return PRIORITY_TO_API[priority];
}

export function toApiSupportTicketCategory(category: SupportTicketCategory) {
  return CATEGORY_TO_API[category];
}

export const supportAssigneeOptions = [
  "Unassigned",
  "Chinonso Eze",
  "Ngozi Amadi",
  "Ada Okoro",
  "Ibrahim Sule",
];

function formatDisplayDateTime(iso: string) {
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

function makeTicket(
  input: Omit<
    SupportTicketRecord,
    | "createdAt"
    | "updatedAt"
    | "createdAtIso"
    | "updatedAtIso"
    | "assigneeUserId"
  > & {
    createdAtIso: string;
    updatedAtIso: string;
    assigneeUserId?: string | null;
  },
): SupportTicketRecord {
  return {
    ...input,
    assigneeUserId: input.assigneeUserId ?? null,
    createdAtIso: input.createdAtIso,
    updatedAtIso: input.updatedAtIso,
    createdAt: formatDisplayDateTime(input.createdAtIso),
    updatedAt: formatDisplayDateTime(input.updatedAtIso),
  };
}

export const demoSupportTickets: SupportTicketRecord[] = [
  makeTicket({
    id: "tkt_01",
    reference: "WV-SUP-2401",
    type: "Support",
    subject: "Unable to download December invoice PDF",
    description:
      "Finance tried exporting INV-1042 from the billing portal and the download fails with a blank page.",
    status: "Open",
    priority: "High",
    category: "Billing",
    companyId: "c2",
    companyName: "Acme Outsourcing Ltd",
    companyInitials: "AO",
    companyAccent: "#08bb1e",
    requesterName: "Grace Adeniyi",
    requesterEmail: "finance@acmeoutsourcing.com",
    assigneeName: null,
    createdAtIso: "2026-12-13T08:20:00.000Z",
    updatedAtIso: "2026-12-13T08:20:00.000Z",
    notes: [
      {
        id: "note_01a",
        authorName: "Grace Adeniyi",
        body: "Happens on Chrome and Edge. Screenshot attached in email.",
        createdAt: "13 Dec 2026, 09:20",
        internal: false,
        fromCompany: true,
      attachment: null,
      },
    ],
  }),
  makeTicket({
    id: "tkt_02",
    reference: "WV-CMP-1188",
    type: "Complaint",
    subject: "Account suspended without prior notice",
    description:
      "Bright Workforce says their workspace was suspended overnight and they were not warned about the past-due invoice.",
    status: "In progress",
    priority: "Urgent",
    category: "Account",
    companyId: "c3",
    companyName: "Bright Workforce Ltd",
    companyInitials: "BW",
    companyAccent: "#d4921a",
    requesterName: "Michael Okeke",
    requesterEmail: "michael@brightworkforce.com",
    assigneeName: "Chinonso Eze",
    createdAtIso: "2026-12-12T16:40:00.000Z",
    updatedAtIso: "2026-12-13T10:05:00.000Z",
    notes: [
      {
        id: "note_02a",
        authorName: "Michael Okeke",
        body: "We paid via bank transfer yesterday. Please restore access immediately.",
        createdAt: "12 Dec 2026, 17:40",
        internal: false,
        fromCompany: true,
      attachment: null,
      },
      {
        id: "note_02b",
        authorName: "Chinonso Eze",
        body: "Payment is pending reconciliation. Asking billing to confirm transfer reference.",
        createdAt: "13 Dec 2026, 11:05",
        internal: true,
        fromCompany: false,
      attachment: null,
      },
    ],
  }),
  makeTicket({
    id: "tkt_03",
    reference: "WV-SUP-2394",
    type: "Support",
    subject: "Owner invite expired during onboarding",
    description:
      "Need the org owner invite resent for Apex Facilities so they can finish first login.",
    status: "Waiting on company",
    priority: "Medium",
    category: "Access",
    companyId: "c6",
    companyName: "Horizon Temp Staffing",
    companyInitials: "HT",
    companyAccent: "#2f8fdb",
    requesterName: "Amaka Umeh",
    requesterEmail: "ops@horizontemp.ng",
    assigneeName: "Ngozi Amadi",
    createdAtIso: "2026-12-11T12:10:00.000Z",
    updatedAtIso: "2026-12-12T09:30:00.000Z",
    notes: [
      {
        id: "note_03a",
        authorName: "Ngozi Amadi",
        body: "Invite resent. Waiting for owner to accept.",
        createdAt: "12 Dec 2026, 10:30",
        internal: true,
        fromCompany: false,
      attachment: null,
      },
    ],
  }),
  makeTicket({
    id: "tkt_04",
    reference: "WV-CMP-1175",
    type: "Complaint",
    subject: "Verification rejected without clear reason",
    description:
      "Company says the rejection note was too vague and they want a checklist of missing CAC documents.",
    status: "Open",
    priority: "High",
    category: "Verification",
    companyId: "c4",
    companyName: "Nexus Facility Partners",
    companyInitials: "NF",
    companyAccent: "#1f9e8f",
    requesterName: "Sandra Ike",
    requesterEmail: "compliance@nexusfacility.ng",
    assigneeName: null,
    createdAtIso: "2026-12-13T07:05:00.000Z",
    updatedAtIso: "2026-12-13T07:05:00.000Z",
    notes: [],
  }),
  makeTicket({
    id: "tkt_05",
    reference: "WV-SUP-2380",
    type: "Support",
    subject: "Employee CSV import failing on phone column",
    description:
      "Import aborts after row 48 with an invalid phone format error even after cleaning the sheet.",
    status: "In progress",
    priority: "Medium",
    category: "Technical",
    companyId: "c1",
    companyName: "Global Talent Solutions",
    companyInitials: "GT",
    companyAccent: "#08bb1e",
    requesterName: "Helen Bassey",
    requesterEmail: "hr@globaltalent.com",
    assigneeName: "Ibrahim Sule",
    createdAtIso: "2026-12-10T14:25:00.000Z",
    updatedAtIso: "2026-12-12T15:50:00.000Z",
    notes: [
      {
        id: "note_05a",
        authorName: "Helen Bassey",
        body: "Using the latest template from the employee tools page.",
        createdAt: "10 Dec 2026, 15:25",
        internal: false,
        fromCompany: true,
      attachment: null,
      },
      {
        id: "note_05b",
        authorName: "Ibrahim Sule",
        body: "Reproduced with numbers missing country code. Preparing fix note.",
        createdAt: "12 Dec 2026, 16:50",
        internal: true,
        fromCompany: false,
      attachment: null,
      },
    ],
  }),
  makeTicket({
    id: "tkt_06",
    reference: "WV-SUP-2361",
    type: "Support",
    subject: "Need help switching from monthly to annual billing",
    description:
      "Owner wants to convert Growth to annual before the next invoice date and confirm the proration.",
    status: "Resolved",
    priority: "Low",
    category: "Billing",
    companyId: "c5",
    companyName: "PrimeGuard Security Co",
    companyInitials: "PG",
    companyAccent: "#051c3d",
    requesterName: "Tobi Adebayo",
    requesterEmail: "tobi@primeguard.ng",
    assigneeName: "Ada Okoro",
    createdAtIso: "2026-12-08T10:00:00.000Z",
    updatedAtIso: "2026-12-09T13:15:00.000Z",
    notes: [
      {
        id: "note_06a",
        authorName: "Ada Okoro",
        body: "Switched billing cycle and shared proration breakdown. Company confirmed.",
        createdAt: "09 Dec 2026, 14:15",
        internal: true,
        fromCompany: false,
      attachment: null,
      },
    ],
  }),
  makeTicket({
    id: "tkt_07",
    reference: "WV-CMP-1160",
    type: "Complaint",
    subject: "Support response took longer than promised SLA",
    description:
      "Customer escalated because a previous billing ticket stayed unanswered for three business days.",
    status: "Closed",
    priority: "Medium",
    category: "Other",
    companyId: "c8",
    companyName: "Atlas Contract Services",
    companyInitials: "AC",
    companyAccent: "#7c3aed",
    requesterName: "Funke Ajayi",
    requesterEmail: "funke@atlascontract.ng",
    assigneeName: "Ngozi Amadi",
    createdAtIso: "2026-12-01T09:40:00.000Z",
    updatedAtIso: "2026-12-05T17:00:00.000Z",
    notes: [
      {
        id: "note_07a",
        authorName: "Ngozi Amadi",
        body: "Apologised, resolved original issue, and closed with follow-up survey.",
        createdAt: "05 Dec 2026, 18:00",
        internal: true,
        fromCompany: false,
      attachment: null,
      },
    ],
  }),
  makeTicket({
    id: "tkt_08",
    reference: "WV-SUP-2408",
    type: "Support",
    subject: "MFA reset for suspended payroll officer",
    description:
      "Need guidance restoring MFA after the officer was reactivated in company settings.",
    status: "Open",
    priority: "Urgent",
    category: "Access",
    companyId: "c7",
    companyName: "Vertex People Group",
    companyInitials: "VP",
    companyAccent: "#c94b6a",
    requesterName: "Rita Nwosu",
    requesterEmail: "rita@vertexpeople.ng",
    assigneeName: null,
    createdAtIso: "2026-12-13T11:45:00.000Z",
    updatedAtIso: "2026-12-13T11:45:00.000Z",
    notes: [],
  }),
];

export function getSupportTicketStats(items: SupportTicketRecord[]) {
  const openStatuses = new Set<SupportTicketStatus>([
    "Open",
    "In progress",
    "Waiting on company",
  ]);

  return {
    total: items.length,
    open: items.filter((item) => openStatuses.has(item.status)).length,
    inProgress: items.filter((item) => item.status === "In progress").length,
    urgent: items.filter(
      (item) => item.priority === "Urgent" && openStatuses.has(item.status),
    ).length,
    resolved: items.filter((item) => item.status === "Resolved").length,
  };
}

export function createSupportTicketId() {
  return `tkt_${Math.random().toString(36).slice(2, 9)}`;
}

export function createSupportNoteId() {
  return `note_${Math.random().toString(36).slice(2, 9)}`;
}

export function createSupportReference(type: SupportTicketType) {
  const prefix = type === "Complaint" ? "WV-CMP" : "WV-SUP";
  const number = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${number}`;
}

export function touchTicketTimestamps(now = new Date()) {
  const iso = now.toISOString();
  return {
    updatedAtIso: iso,
    updatedAt: formatDisplayDateTime(iso),
  };
}

export function mapApiSupportTicket(item: ApiSupportTicket): SupportTicketRecord {
  return makeTicket({
    id: item.id,
    reference: item.reference,
    type: TYPE_FROM_API[item.type],
    subject: item.subject,
    description: item.description,
    status: STATUS_FROM_API[item.status],
    priority: PRIORITY_FROM_API[item.priority],
    category: CATEGORY_FROM_API[item.category],
    companyId: item.organisationId,
    companyName: item.organisationName ?? "Unknown company",
    companyInitials: item.organisationInitials ?? "WV",
    companyAccent: item.primaryColour ?? "#051c3d",
    requesterName: item.requesterName,
    requesterEmail: item.requesterEmail,
    assigneeUserId: item.assigneeUserId,
    assigneeName: item.assigneeName,
    createdAtIso: item.createdAt,
    updatedAtIso: item.updatedAt,
    notes: item.notes.map((note) => ({
      id: note.id,
      authorName: note.authorName,
      body: note.body,
      createdAt: formatDisplayDateTime(note.createdAt),
      internal: note.internal,
      fromCompany: Boolean(note.fromCompany),
      attachment: note.attachment
        ? {
            fileName: note.attachment.fileName,
            mimeType: note.attachment.mimeType,
            fileSize: note.attachment.fileSize,
            downloadPath: note.attachment.downloadPath,
          }
        : null,
    })),
  });
}
