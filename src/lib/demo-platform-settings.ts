export type PlatformSettingsSectionId =
  | "identity"
  | "branding"
  | "regional"
  | "invites"
  | "email"
  | "support"
  | "billing"
  | "operations";

export type PlatformSettingsNavGroup = {
  id: string;
  label: string;
  items: { id: PlatformSettingsSectionId; label: string }[];
};

export const platformSettingsNavGroups: PlatformSettingsNavGroup[] = [
  {
    id: "general",
    label: "General",
    items: [
      { id: "identity", label: "Platform identity" },
      { id: "branding", label: "Branding" },
      { id: "regional", label: "Regional" },
    ],
  },
  {
    id: "access",
    label: "Access",
    items: [{ id: "invites", label: "Invites & sessions" }],
  },
  {
    id: "communications",
    label: "Communications",
    items: [
      { id: "email", label: "Transactional email" },
      { id: "support", label: "Support defaults" },
    ],
  },
  {
    id: "commerce",
    label: "Commerce",
    items: [{ id: "billing", label: "Billing defaults" }],
  },
  {
    id: "ops",
    label: "Operations",
    items: [{ id: "operations", label: "Maintenance & flags" }],
  },
];

export const platformSettingsSectionIds = platformSettingsNavGroups.flatMap(
  (group) => group.items.map((item) => item.id),
);

export function isPlatformSettingsSectionId(
  value: string,
): value is PlatformSettingsSectionId {
  return platformSettingsSectionIds.includes(value as PlatformSettingsSectionId);
}

export type PlatformSettingsState = {
  appName: string;
  legalName: string;
  supportEmail: string;
  supportPhone: string;
  website: string;
  primaryColour: string;
  secondaryColour: string;
  logoUrl: string;
  timezone: string;
  locale: string;
  currency: string;
  dateFormat: string;
  inviteExpiryHours: string;
  inviteAcceptBaseUrl: string;
  sessionMinutes: string;
  refreshDays: string;
  requireAdminMfa: boolean;
  mailFromName: string;
  mailFromAddress: string;
  mailBounceAddress: string;
  mailProvider: string;
  defaultTicketPriority: string;
  defaultTicketSlaHours: string;
  supportOpsNote: string;
  invoicePrefix: string;
  taxLabel: string;
  taxPercent: string;
  paymentTermsDays: string;
  invoiceIssuerName: string;
  invoiceIssuerEmail: string;
  invoiceIssuerAddress: string;
  invoiceIssuerRegistrationNumber: string;
  platformBillingCheckHour: number;
  platformInvoiceReminderDays: number;
  subscriptionReminderDays: number;
  maintenanceMode: boolean;
  allowNewCompanies: boolean;
  allowSelfServeSignup: boolean;
  enableAiAssist: boolean;
};

export const defaultPlatformSettings: PlatformSettingsState = {
  appName: "WorkVale",
  legalName: "WorkVale Technologies Ltd",
  supportEmail: "support@workvale.local",
  supportPhone: "+234 800 000 0000",
  website: "https://workvale.local",
  primaryColour: "#08BB1E",
  secondaryColour: "#051c3d",
  logoUrl: "/workvale-logo.png",
  timezone: "Africa/Lagos",
  locale: "en-NG",
  currency: "NGN",
  dateFormat: "DD MMM YYYY",
  inviteExpiryHours: "72",
  inviteAcceptBaseUrl: "http://localhost:3001/set-password",
  sessionMinutes: "15",
  refreshDays: "7",
  requireAdminMfa: true,
  mailFromName: "WorkVale",
  mailFromAddress: "noreply@workvale.local",
  mailBounceAddress: "bounces@workvale.local",
  mailProvider: "zeptomail",
  defaultTicketPriority: "medium",
  defaultTicketSlaHours: "24",
  supportOpsNote: "",
  invoicePrefix: "WV-INV",
  taxLabel: "VAT",
  taxPercent: "7.5",
  paymentTermsDays: "14",
  invoiceIssuerName: "WorkVale",
  invoiceIssuerEmail: "",
  invoiceIssuerAddress: "",
  invoiceIssuerRegistrationNumber: "",
  platformBillingCheckHour: 1,
  platformInvoiceReminderDays: 3,
  subscriptionReminderDays: 7,
  maintenanceMode: false,
  allowNewCompanies: true,
  allowSelfServeSignup: false,
  enableAiAssist: true,
};

export const timezoneOptions = [
  { value: "Africa/Lagos", label: "Africa/Lagos (WAT)" },
  { value: "Africa/Accra", label: "Africa/Accra (GMT)" },
  { value: "Africa/Nairobi", label: "Africa/Nairobi (EAT)" },
  { value: "UTC", label: "UTC" },
];

export const localeOptions = [
  { value: "en-NG", label: "English (Nigeria)" },
  { value: "en-GH", label: "English (Ghana)" },
  { value: "en-KE", label: "English (Kenya)" },
  { value: "en-GB", label: "English (UK)" },
];

export const currencyOptions = [
  { value: "NGN", label: "NGN — Nigerian Naira" },
  { value: "GHS", label: "GHS — Ghanaian Cedi" },
  { value: "KES", label: "KES — Kenyan Shilling" },
  { value: "USD", label: "USD — US Dollar" },
];

export const mailProviderOptions = [
  { value: "zeptomail", label: "ZeptoMail" },
  { value: "console", label: "Console (development)" },
];

export const ticketPriorityOptions = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];
