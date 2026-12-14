export type IntegrationCategory =
  | "Payments"
  | "Email"
  | "Storage"
  | "Messaging"
  | "Identity"
  | "Analytics";

export type IntegrationStatus =
  | "Connected"
  | "Disconnected"
  | "Error"
  | "Coming soon";

export type IntegrationEnvironment = "Live" | "Test" | "N/A";

export type IntegrationQuickTab =
  | "all"
  | "connected"
  | "available"
  | "attention";

export type IntegrationRecord = {
  id: string;
  name: string;
  slug: string;
  provider: string;
  category: IntegrationCategory;
  status: IntegrationStatus;
  environment: IntegrationEnvironment;
  description: string;
  initials: string;
  accent: string;
  docsUrl: string;
  webhookUrl: string | null;
  lastSyncedAt: string | null;
  lastError: string | null;
  /** Masked secret preview — never a real key */
  secretHint: string | null;
  publicKeyHint: string | null;
  configNotes: string;
  enabled: boolean;
  updatedAt: string;
};

export const integrationQuickTabs: {
  value: IntegrationQuickTab;
  label: string;
}[] = [
  { value: "all", label: "All" },
  { value: "connected", label: "Connected" },
  { value: "available", label: "Available" },
  { value: "attention", label: "Needs attention" },
];

export const integrationCategoryOptions: {
  value: IntegrationCategory | "all";
  label: string;
}[] = [
  { value: "all", label: "All categories" },
  { value: "Payments", label: "Payments" },
  { value: "Email", label: "Email" },
  { value: "Storage", label: "Storage" },
  { value: "Messaging", label: "Messaging" },
  { value: "Identity", label: "Identity" },
  { value: "Analytics", label: "Analytics" },
];

export const integrationStatusOptions: {
  value: IntegrationStatus | "all";
  label: string;
}[] = [
  { value: "all", label: "All statuses" },
  { value: "Connected", label: "Connected" },
  { value: "Disconnected", label: "Disconnected" },
  { value: "Error", label: "Error" },
  { value: "Coming soon", label: "Coming soon" },
];

export function matchesIntegrationQuickTab(
  item: IntegrationRecord,
  tab: IntegrationQuickTab,
) {
  if (tab === "connected") return item.status === "Connected";
  if (tab === "available")
    return item.status === "Disconnected" || item.status === "Coming soon";
  if (tab === "attention") return item.status === "Error";
  return true;
}

export function getIntegrationStats(items: IntegrationRecord[]) {
  return {
    total: items.length,
    connected: items.filter((item) => item.status === "Connected").length,
    attention: items.filter((item) => item.status === "Error").length,
    available: items.filter(
      (item) =>
        item.status === "Disconnected" || item.status === "Coming soon",
    ).length,
  };
}

export function formatIntegrationTimestamp(iso: string | null) {
  if (!iso) return "—";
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

export function createDemoIntegrations(): IntegrationRecord[] {
  const now = Date.now();
  const hoursAgo = (hours: number) =>
    new Date(now - hours * 60 * 60 * 1000).toISOString();

  return [
    {
      id: "int-paystack",
      name: "Paystack",
      slug: "paystack",
      provider: "Paystack",
      category: "Payments",
      status: "Connected",
      environment: "Live",
      description:
        "Collect platform subscription payments and invoice settlements via cards, transfers, and USSD.",
      initials: "PS",
      accent: "#0BA4DB",
      docsUrl: "https://paystack.com/docs",
      webhookUrl: "https://api.workvale.local/webhooks/paystack",
      lastSyncedAt: hoursAgo(2),
      lastError: null,
      secretHint: "sk_live_••••••••4f2a",
      publicKeyHint: "pk_live_••••••••91c3",
      configNotes: "Primary payment rail for Nigerian company subscriptions.",
      enabled: true,
      updatedAt: hoursAgo(2),
    },
    {
      id: "int-flutterwave",
      name: "Flutterwave",
      slug: "flutterwave",
      provider: "Flutterwave",
      category: "Payments",
      status: "Disconnected",
      environment: "Test",
      description:
        "Alternate payment provider for cards and local methods. Use as failover or regional expansion.",
      initials: "FW",
      accent: "#F5A623",
      docsUrl: "https://developer.flutterwave.com",
      webhookUrl: "https://api.workvale.local/webhooks/flutterwave",
      lastSyncedAt: null,
      lastError: null,
      secretHint: null,
      publicKeyHint: null,
      configNotes: "Connect when Paystack coverage or settlement needs a backup.",
      enabled: false,
      updatedAt: hoursAgo(48),
    },
    {
      id: "int-zeptomail",
      name: "ZeptoMail",
      slug: "zeptomail",
      provider: "Zoho ZeptoMail",
      category: "Email",
      status: "Connected",
      environment: "Live",
      description:
        "Transactional email for invites, password resets, billing notices, and support replies.",
      initials: "ZM",
      accent: "#E56717",
      docsUrl: "https://www.zoho.com/zeptomail/",
      webhookUrl: null,
      lastSyncedAt: hoursAgo(1),
      lastError: null,
      secretHint: "zm_token_••••••••b8e1",
      publicKeyHint: null,
      configNotes: "Falls back to console logging when the token is unset.",
      enabled: true,
      updatedAt: hoursAgo(6),
    },
    {
      id: "int-object-storage",
      name: "Object storage",
      slug: "object-storage",
      provider: "S3-compatible",
      category: "Storage",
      status: "Error",
      environment: "Live",
      description:
        "Company logos, verification documents, employee files, and invoice PDFs.",
      initials: "S3",
      accent: "#051c3d",
      docsUrl: "https://docs.aws.amazon.com/s3/",
      webhookUrl: null,
      lastSyncedAt: hoursAgo(14),
      lastError: "Access key rejected — check S3_ACCESS_KEY_ID / secret.",
      secretHint: "AKIA••••••••7Q2M",
      publicKeyHint: null,
      configNotes: "Bucket workvale · endpoint configured in platform env.",
      enabled: true,
      updatedAt: hoursAgo(14),
    },
    {
      id: "int-google-workspace",
      name: "Google Workspace SSO",
      slug: "google-workspace-sso",
      provider: "Google",
      category: "Identity",
      status: "Disconnected",
      environment: "N/A",
      description:
        "Optional SSO for platform staff. Organisations can later enable domain-based login.",
      initials: "GW",
      accent: "#4285F4",
      docsUrl: "https://developers.google.com/identity",
      webhookUrl: null,
      lastSyncedAt: null,
      lastError: null,
      secretHint: null,
      publicKeyHint: null,
      configNotes: "Not required for MVP invite/password auth.",
      enabled: false,
      updatedAt: hoursAgo(120),
    },
    {
      id: "int-whatsapp",
      name: "WhatsApp Business",
      slug: "whatsapp-business",
      provider: "Meta",
      category: "Messaging",
      status: "Coming soon",
      environment: "N/A",
      description:
        "Operational alerts and payroll notices over WhatsApp. Planned for post-MVP messaging.",
      initials: "WA",
      accent: "#25D366",
      docsUrl: "https://developers.facebook.com/docs/whatsapp",
      webhookUrl: null,
      lastSyncedAt: null,
      lastError: null,
      secretHint: null,
      publicKeyHint: null,
      configNotes: "Tracked in Phase 5 — SMS / WhatsApp buffer.",
      enabled: false,
      updatedAt: hoursAgo(200),
    },
    {
      id: "int-sms",
      name: "SMS gateway",
      slug: "sms-gateway",
      provider: "Termii / Africa's Talking",
      category: "Messaging",
      status: "Coming soon",
      environment: "N/A",
      description:
        "OTP and attendance reminders via SMS for workforce without reliable email.",
      initials: "SMS",
      accent: "#1769ad",
      docsUrl: "#",
      webhookUrl: null,
      lastSyncedAt: null,
      lastError: null,
      secretHint: null,
      publicKeyHint: null,
      configNotes: "Provider selection deferred until messaging phase.",
      enabled: false,
      updatedAt: hoursAgo(200),
    },
    {
      id: "int-posthog",
      name: "Product analytics",
      slug: "product-analytics",
      provider: "PostHog",
      category: "Analytics",
      status: "Disconnected",
      environment: "Test",
      description:
        "Optional product analytics for admin funnel and feature adoption (privacy-aware).",
      initials: "PH",
      accent: "#1D4AFF",
      docsUrl: "https://posthog.com/docs",
      webhookUrl: null,
      lastSyncedAt: null,
      lastError: null,
      secretHint: null,
      publicKeyHint: null,
      configNotes: "Keep disabled until privacy review is complete.",
      enabled: false,
      updatedAt: hoursAgo(72),
    },
  ];
}
