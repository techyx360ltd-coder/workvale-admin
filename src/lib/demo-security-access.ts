export type SecuritySectionId =
  | "mfa"
  | "passwords"
  | "sessions"
  | "lockout"
  | "network"
  | "sso"
  | "privacy";

export const securityAccessNavGroups = [
  {
    id: "auth",
    label: "Authentication",
    items: [
      { id: "mfa" as const, label: "Multi-factor auth" },
      { id: "passwords" as const, label: "Password policy" },
      { id: "sessions" as const, label: "Sessions" },
      { id: "lockout" as const, label: "Lockout & alerts" },
    ],
  },
  {
    id: "boundary",
    label: "Boundaries",
    items: [
      { id: "network" as const, label: "Network & IPs" },
      { id: "sso" as const, label: "SSO" },
    ],
  },
  {
    id: "compliance",
    label: "Compliance",
    items: [{ id: "privacy" as const, label: "Privacy & retention" }],
  },
];

export function isSecuritySectionId(value: string): value is SecuritySectionId {
  return securityAccessNavGroups.some((group) =>
    group.items.some((item) => item.id === value),
  );
}

export type SecuritySettingsState = {
  mfaSuperAdmin: boolean;
  mfaOrgOwner: boolean;
  mfaPayroll: boolean;
  mfaFinance: boolean;
  mfaOptionalStaff: boolean;
  passwordMinLength: string;
  passwordRequireMixed: boolean;
  passwordRequireNumber: boolean;
  passwordRequireSymbol: boolean;
  passwordHistory: string;
  passwordExpiryDays: string;
  idleTimeoutMinutes: string;
  maxConcurrentSessions: string;
  revokeOnPasswordChange: boolean;
  lockoutAttempts: string;
  lockoutMinutes: string;
  alertOnNewDevice: boolean;
  ipAllowlistEnabled: boolean;
  ipAllowlist: string;
  ssoEnabled: boolean;
  ssoProvider: string;
  auditRetentionDays: string;
  sessionLogRetentionDays: string;
  ndpaMode: boolean;
};

export const defaultSecuritySettings: SecuritySettingsState = {
  mfaSuperAdmin: true,
  mfaOrgOwner: true,
  mfaPayroll: true,
  mfaFinance: true,
  mfaOptionalStaff: true,
  passwordMinLength: "12",
  passwordRequireMixed: true,
  passwordRequireNumber: true,
  passwordRequireSymbol: true,
  passwordHistory: "5",
  passwordExpiryDays: "90",
  idleTimeoutMinutes: "240",
  maxConcurrentSessions: "3",
  revokeOnPasswordChange: true,
  lockoutAttempts: "5",
  lockoutMinutes: "15",
  alertOnNewDevice: true,
  ipAllowlistEnabled: false,
  ipAllowlist: "",
  ssoEnabled: false,
  ssoProvider: "none",
  auditRetentionDays: "365",
  sessionLogRetentionDays: "90",
  ndpaMode: true,
};

export const ssoProviderOptions = [
  { value: "none", label: "Disabled" },
  { value: "google", label: "Google Workspace" },
  { value: "microsoft", label: "Microsoft Entra ID" },
];

export type ActiveSessionRow = {
  id: string;
  userName: string;
  email: string;
  role: string;
  device: string;
  ip: string;
  location: string;
  lastActive: string;
  current: boolean;
};

export const demoActiveSessions: ActiveSessionRow[] = [
  {
    id: "sess-1",
    userName: "Platform Admin",
    email: "admin@workvale.local",
    role: "Super Admin",
    device: "Chrome · Windows",
    ip: "102.89.23.14",
    location: "Lagos, NG",
    lastActive: "Just now",
    current: true,
  },
  {
    id: "sess-2",
    userName: "Ada Obi",
    email: "ada.obi@workvale.local",
    role: "Platform Operator",
    device: "Safari · macOS",
    ip: "105.112.8.41",
    location: "Abuja, NG",
    lastActive: "12 min ago",
    current: false,
  },
  {
    id: "sess-3",
    userName: "Chidi Okeke",
    email: "chidi.okeke@workvale.local",
    role: "Support",
    device: "Firefox · Linux",
    ip: "197.210.53.9",
    location: "Port Harcourt, NG",
    lastActive: "1 hour ago",
    current: false,
  },
];
