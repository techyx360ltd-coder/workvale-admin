export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3000/api/v1";

export const REALTIME_BASE =
  process.env.NEXT_PUBLIC_REALTIME_URL ??
  API_BASE.replace(/\/api\/v1\/?$/, "");

/** Pre-cookie storage key; only cleared now so old tokens do not linger. */
const LEGACY_ADMIN_TOKEN_KEY = "workvale_admin_token";

/**
 * Identifies this app to the API. Sessions live in httpOnly cookies scoped to
 * this app, and the API only reads them when this header is present.
 */
export const CLIENT_APP = "admin";
export const CLIENT_APP_HEADER = "X-WorkVale-App";

export type LoginSuccess = {
  mfaRequired: false;
  user?: {
    id: string;
    email: string;
    firstName?: string | null;
    lastName?: string | null;
  };
};

export type LoginMfaRequired = {
  mfaRequired: true;
  mfaToken: string;
};

export type LoginResponse = LoginSuccess | LoginMfaRequired;

export type ApiBusinessCategoryStatus = "active" | "inactive";

export type ApiBusinessCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  status: ApiBusinessCategoryStatus;
  companiesCount: number;
  createdAt: string;
  updatedAt: string;
};

type ApiErrorBody = {
  message?: string | string[];
};

export function clearAdminSession() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(LEGACY_ADMIN_TOKEN_KEY);
}

function withAppHeaders(init: RequestInit = {}): RequestInit {
  const headers = new Headers(init.headers);
  headers.set(CLIENT_APP_HEADER, CLIENT_APP);
  if (
    !headers.has("Content-Type") &&
    init.body &&
    !(init.body instanceof FormData)
  ) {
    headers.set("Content-Type", "application/json");
  }
  return { ...init, headers, credentials: "include" };
}

let refreshInFlight: Promise<boolean> | null = null;
/** Set when the API ended the session for inactivity. */
let sessionEndedForIdle = false;

/**
 * Swaps the refresh cookie for a new access cookie. Concurrent callers share
 * one request, because refresh tokens are single-use.
 */
export function refreshSession(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = fetch(
      `${API_BASE}/auth/refresh`,
      withAppHeaders({ method: "POST", body: "{}" }),
    )
      .then(async (response) => {
        if (!response.ok) {
          const data = (await response.json().catch(() => null)) as
            | ApiErrorBody
            | null;
          sessionEndedForIdle = /inactivity/i.test(extractErrorMessage(data, ""));
        }
        return response.ok;
      })
      .catch(() => false)
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

function redirectToLogin() {
  if (typeof window === "undefined") return;
  clearAdminSession();
  if (window.location.pathname !== "/login") {
    const next = `${window.location.pathname}${window.location.search}`;
    const reason = sessionEndedForIdle ? "&reason=idle" : "";
    window.location.href = `/login?next=${encodeURIComponent(next)}${reason}`;
  }
}

/**
 * Authenticated fetch: sends the session cookie, and on 401 refreshes once and
 * retries before sending the user to the login page.
 */
/** Tells the API the user is active, so the idle timeout does not end the session. */
export async function pingActivity() {
  try {
    await sessionFetch("/auth/activity", { method: "POST", body: "{}" });
  } catch {
    // Best effort; the next real request also counts as activity.
  }
}

async function sessionFetch(path: string, init: RequestInit = {}) {
  const url = `${API_BASE}${path}`;
  let response = await fetch(url, withAppHeaders(init));
  if (response.status === 401 && (await refreshSession())) {
    response = await fetch(url, withAppHeaders(init));
  }
  if (response.status === 401) {
    redirectToLogin();
  }
  return response;
}

export async function logoutRequest() {
  try {
    await fetch(
      `${API_BASE}/auth/logout`,
      withAppHeaders({ method: "POST", body: "{}" }),
    );
  } catch {
    // Local sign-out still proceeds if the API is unreachable.
  }
  clearAdminSession();
}

function extractErrorMessage(data: ApiErrorBody | null, fallback: string) {
  if (Array.isArray(data?.message)) {
    return data.message.join(", ");
  }
  if (typeof data?.message === "string") {
    return data.message;
  }
  return fallback;
}

async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
  fallbackError = "Request failed.",
): Promise<T> {
  const response = await sessionFetch(path, init);

  const data = (await response.json().catch(() => null)) as
    | T
    | ApiErrorBody
    | null;

  if (!response.ok) {
    throw new Error(extractErrorMessage(data as ApiErrorBody | null, fallbackError));
  }

  return data as T;
}

export async function loginRequest(
  email: string,
  password: string,
): Promise<LoginResponse> {
  const response = await fetch(
    `${API_BASE}/auth/login`,
    withAppHeaders({
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  );

  const data = (await response.json().catch(() => null)) as
    | LoginResponse
    | ApiErrorBody
    | null;

  if (!response.ok) {
    throw new Error(
      extractErrorMessage(
        data as ApiErrorBody | null,
        "Unable to log in. Check your email and password.",
      ),
    );
  }

  return data as LoginResponse;
}

export async function verifyMfaRequest(
  mfaToken: string,
  code: string,
): Promise<LoginSuccess> {
  const response = await fetch(
    `${API_BASE}/auth/mfa/verify`,
    withAppHeaders({
      method: "POST",
      body: JSON.stringify({ mfaToken, code }),
    }),
  );
  const data = (await response.json().catch(() => null)) as
    | LoginSuccess
    | ApiErrorBody
    | null;
  if (!response.ok) {
    throw new Error(
      extractErrorMessage(
        data as ApiErrorBody | null,
        "That code did not work. Try again.",
      ),
    );
  }
  return data as LoginSuccess;
}

export type AdminMe = {
  id: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  isPlatformUser?: boolean;
  roles: string[];
  permissions: string[];
  mfaEnabled?: boolean;
  mfaRecoveryCodesRemaining?: number;
  requiresMfaSetup?: boolean;
  /** Sign out after this many idle seconds; null means no idle limit. */
  sessionIdleTimeoutSeconds?: number | null;
};

export type MfaSetupResponse = {
  secret: string;
  otpauth: string;
  qrCodeDataUrl: string;
};

export type AuthSession = {
  id: string;
  app: string;
  ip: string | null;
  location: string | null;
  userAgent: string | null;
  mfaVerified: boolean;
  createdAt: string;
  lastUsedAt: string;
  expiresAt: string;
  current: boolean;
};

export type LoginHistoryEntry = {
  id: string;
  app: string;
  ip: string | null;
  location: string | null;
  userAgent: string | null;
  mfaVerified: boolean;
  signedInAt: string;
  lastUsedAt: string;
  endedAt: string | null;
  endedReason: string | null;
  active: boolean;
  current: boolean;
};

export function startMfaSetup(currentCode?: string) {
  return apiFetch<MfaSetupResponse>(
    "/auth/mfa/setup",
    {
      method: "POST",
      body: JSON.stringify(currentCode ? { currentCode } : {}),
    },
    "Unable to start two-step verification setup.",
  );
}

export function enableMfa(code: string) {
  return apiFetch<{ mfaEnabled: true; recoveryCodes: string[] }>(
    "/auth/mfa/enable",
    { method: "POST", body: JSON.stringify({ code }) },
    "That code did not work. Try again.",
  );
}

export function disableMfa(code: string) {
  return apiFetch<{ mfaEnabled: false }>(
    "/auth/mfa/disable",
    { method: "POST", body: JSON.stringify({ code }) },
    "Unable to turn off two-step verification.",
  );
}

export function regenerateRecoveryCodes(code: string) {
  return apiFetch<{ recoveryCodes: string[] }>(
    "/auth/mfa/recovery-codes",
    { method: "POST", body: JSON.stringify({ code }) },
    "Unable to create new recovery codes.",
  );
}

export function listAuthSessions() {
  return apiFetch<{ items: AuthSession[] }>(
    "/auth/sessions",
    { method: "GET" },
    "Unable to load your sessions.",
  );
}

export function revokeAuthSession(id: string) {
  return apiFetch<{ revoked: true; current: boolean }>(
    `/auth/sessions/${id}`,
    { method: "DELETE" },
    "Unable to sign out that session.",
  );
}

export function revokeOtherAuthSessions() {
  return apiFetch<{ revoked: number }>(
    "/auth/sessions/revoke-others",
    { method: "POST" },
    "Unable to sign out other sessions.",
  );
}

export function getLoginHistory() {
  return apiFetch<{ items: LoginHistoryEntry[] }>(
    "/auth/login-history",
    { method: "GET" },
    "Unable to load login history.",
  );
}

/** Current signed-in user, or null when there is no valid session. */
export async function fetchAdminMe(): Promise<AdminMe | null> {
  let response = await fetch(`${API_BASE}/auth/me`, withAppHeaders());
  if (response.status === 401 && (await refreshSession())) {
    response = await fetch(`${API_BASE}/auth/me`, withAppHeaders());
  }
  if (!response.ok) return null;
  return (await response.json().catch(() => null)) as AdminMe | null;
}

export async function updateAdminMe(payload: {
  firstName: string;
  lastName: string;
  phone?: string | null;
  jobTitle?: string | null;
}): Promise<AdminMe> {
  return apiFetch<AdminMe>("/auth/me", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function listBusinessCategories(params?: {
  status?: ApiBusinessCategoryStatus;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiFetch<ApiBusinessCategory[]>(
    `/business-categories${suffix}`,
    { method: "GET" },
    "Unable to load business categories.",
  );
}

export async function createBusinessCategory(payload: {
  name: string;
  slug?: string;
  description?: string;
  status?: ApiBusinessCategoryStatus;
}) {
  return apiFetch<ApiBusinessCategory>(
    "/business-categories",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to create category.",
  );
}

export async function updateBusinessCategory(
  id: string,
  payload: {
    name?: string;
    slug?: string;
    description?: string | null;
    status?: ApiBusinessCategoryStatus;
  },
) {
  return apiFetch<ApiBusinessCategory>(
    `/business-categories/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
    "Unable to update category.",
  );
}

export async function deleteBusinessCategory(id: string) {
  return apiFetch<{ id: string; deleted: true }>(
    `/business-categories/${id}`,
    { method: "DELETE" },
    "Unable to delete category.",
  );
}

export type ApiSubscriptionPlanStatus = "active" | "inactive";

export type ApiSubscriptionPlanAccent =
  | "sky"
  | "green"
  | "teal"
  | "navy"
  | "amber"
  | "rose";

export type ApiSubscriptionPlan = {
  id: string;
  name: string;
  slug: string;
  tagline: string | null;
  description: string | null;
  monthlyPrice: number;
  annualPrice: number;
  currency: string;
  employeeAllowance: number;
  trialDays: number;
  features: string[];
  modules: string[];
  maxApiKeys?: number;
  maxWebhooks?: number;
  limits?: {
    maxApiKeys: number;
    maxWebhooks: number;
  };
  status: ApiSubscriptionPlanStatus;
  isPopular: boolean;
  accent: ApiSubscriptionPlanAccent;
  sortOrder: number;
  companiesCount: number;
  createdAt: string;
  updatedAt: string;
};

export type ApiPlanModuleOption = {
  id: string;
  label: string;
  description: string;
};

export type ApiSubscriptionModuleCatalog = {
  alwaysOn: ApiPlanModuleOption[];
  planGated: ApiPlanModuleOption[];
};

export type CreateSubscriptionPlanPayload = {
  name: string;
  slug?: string;
  tagline?: string;
  description?: string;
  monthlyPrice?: number;
  annualPrice?: number;
  employeeAllowance?: number;
  trialDays?: number;
  features?: string[];
  modules?: string[];
  maxApiKeys?: number;
  maxWebhooks?: number;
  status?: ApiSubscriptionPlanStatus;
  isPopular?: boolean;
  accent?: ApiSubscriptionPlanAccent;
  sortOrder?: number;
};

export type UpdateSubscriptionPlanPayload = Partial<CreateSubscriptionPlanPayload>;

export async function listSubscriptionPlans(params?: {
  status?: ApiSubscriptionPlanStatus;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiFetch<ApiSubscriptionPlan[]>(
    `/subscription-plans${suffix}`,
    { method: "GET" },
    "Unable to load subscription plans.",
  );
}

export async function getSubscriptionModuleCatalog() {
  return apiFetch<ApiSubscriptionModuleCatalog>(
    "/subscription-plans/module-catalog",
    { method: "GET" },
    "Unable to load module catalog.",
  );
}

export async function createSubscriptionPlan(
  payload: CreateSubscriptionPlanPayload,
) {
  return apiFetch<ApiSubscriptionPlan>(
    "/subscription-plans",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to create subscription plan.",
  );
}

export async function updateSubscriptionPlan(
  id: string,
  payload: UpdateSubscriptionPlanPayload,
) {
  return apiFetch<ApiSubscriptionPlan>(
    `/subscription-plans/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
    "Unable to update subscription plan.",
  );
}

export async function activateSubscriptionPlan(id: string) {
  return apiFetch<ApiSubscriptionPlan>(
    `/subscription-plans/${id}/activate`,
    { method: "POST" },
    "Unable to activate subscription plan.",
  );
}

export async function deactivateSubscriptionPlan(id: string) {
  return apiFetch<ApiSubscriptionPlan>(
    `/subscription-plans/${id}/deactivate`,
    { method: "POST" },
    "Unable to deactivate subscription plan.",
  );
}

export async function deleteSubscriptionPlan(id: string) {
  return apiFetch<{ id: string; deleted: true }>(
    `/subscription-plans/${id}`,
    { method: "DELETE" },
    "Unable to delete subscription plan.",
  );
}

export type ApiOrganisationStatus =
  | "draft"
  | "active"
  | "inactive"
  | "suspended"
  | "pending";

export type ApiOrganisationVerificationStatus =
  | "unverified"
  | "pending"
  | "verified"
  | "rejected"
  | "additional_info_required";

export type ApiOrganisationSubscriptionPlan = string;

export type ApiOrganisationSubscriptionStatus =
  | "active"
  | "trial"
  | "past_due"
  | "cancelled"
  | "pending_payment";

export type ApiOrganisation = {
  id: string;
  name: string;
  tradingName: string | null;
  slug: string;
  status: ApiOrganisationStatus;
  verificationStatus: ApiOrganisationVerificationStatus;
  verificationNotes?: string | null;
  businessCategoryId: string | null;
  businessCategory: {
    id: string;
    name: string;
    slug: string;
  } | null;
  industry: string | null;
  businessType: string | null;
  registrationNumber: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  country: string | null;
  state: string | null;
  city: string | null;
  address: string | null;
  subscriptionPlan: ApiOrganisationSubscriptionPlan | null;
  subscriptionStatus: ApiOrganisationSubscriptionStatus | null;
  billingCycle: string | null;
  subscriptionStartDate: string | null;
  trialPeriod: string | null;
  employeeAllowance: number | null;
  employeesManaged: number;
  allowCompanyAccess: boolean;
  logoUrl: string | null;
  primaryColour: string | null;
  secondaryColour: string | null;
  workspaceName: string | null;
  draftMeta?: {
    wizardStep: number | null;
    sendInvite: boolean | null;
    adminEmail: string | null;
    adminFirstName: string | null;
    adminLastName: string | null;
    adminPhone: string | null;
    adminJobTitle: string | null;
  } | null;
  createdAt: string;
  updatedAt: string;
};

export type UpdateOrganisationPayload = {
  name?: string;
  tradingName?: string | null;
  registrationNumber?: string | null;
  businessType?: string | null;
  industry?: string | null;
  businessCategoryId?: string | null;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
  country?: string | null;
  state?: string | null;
  city?: string | null;
  address?: string | null;
  status?: ApiOrganisationStatus;
  verificationStatus?: ApiOrganisationVerificationStatus;
  verificationNotes?: string | null;
  subscriptionPlan?: ApiOrganisationSubscriptionPlan | null;
  subscriptionStatus?: ApiOrganisationSubscriptionStatus | null;
  billingCycle?: string | null;
  subscriptionStartDate?: string | null;
  trialPeriod?: string | null;
  employeeAllowance?: number | null;
  allowCompanyAccess?: boolean;
  logoUrl?: string | null;
  primaryColour?: string | null;
  secondaryColour?: string | null;
  workspaceName?: string | null;
};

export type SaveOrganisationDraftPayload = Omit<
  CreateOrganisationPayload,
  "name" | "status"
> & {
  name?: string;
  wizardStep?: number;
};

export type CreateOrganisationPayload = {
  name: string;
  tradingName?: string;
  slug?: string;
  registrationNumber?: string;
  businessType?: string;
  industry?: string;
  businessCategoryId?: string;
  email?: string;
  phone?: string;
  website?: string;
  country?: string;
  state?: string;
  city?: string;
  address?: string;
  status?: ApiOrganisationStatus;
  verificationStatus?: ApiOrganisationVerificationStatus;
  subscriptionPlan?: ApiOrganisationSubscriptionPlan;
  subscriptionStatus?: ApiOrganisationSubscriptionStatus;
  billingCycle?: string;
  subscriptionStartDate?: string;
  trialPeriod?: string;
  employeeAllowance?: number;
  allowCompanyAccess?: boolean;
  logoUrl?: string;
  primaryColour?: string;
  secondaryColour?: string;
  workspaceName?: string;
  sendInvite?: boolean;
  adminEmail?: string;
  adminFirstName?: string;
  adminLastName?: string;
  adminPhone?: string;
  adminJobTitle?: string;
};

export type CreateOrganisationResponse = {
  organisation: ApiOrganisation;
  adminInvite: {
    inviteToken?: string;
    inviteUrl?: string;
    email?: string;
  } | null;
};

export type ApiPaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export async function listOrganisations(params?: {
  status?: ApiOrganisationStatus;
  verificationStatus?: ApiOrganisationVerificationStatus;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.verificationStatus) {
    query.set("verificationStatus", params.verificationStatus);
  }
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiFetch<ApiOrganisation[]>(
    `/organisations${suffix}`,
    { method: "GET" },
    "Unable to load companies.",
  );
}

export async function listOrganisationsPage(params: {
  status?: ApiOrganisationStatus;
  verificationStatus?: ApiOrganisationVerificationStatus;
  search?: string;
  page: number;
  limit: number;
}) {
  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  if (params.verificationStatus) {
    query.set("verificationStatus", params.verificationStatus);
  }
  if (params.search?.trim()) query.set("search", params.search.trim());
  query.set("page", String(params.page));
  query.set("limit", String(params.limit));

  return apiFetch<{ items: ApiOrganisation[]; meta: ApiPaginationMeta }>(
    `/organisations?${query.toString()}`,
    { method: "GET" },
    "Unable to load companies.",
  );
}

export type ApiCompanySubscription = {
  id: string;
  organisationId: string;
  name: string;
  email: string | null;
  slug: string;
  initials: string;
  primaryColour: string | null;
  secondaryColour: string | null;
  subscriptionPlan: string | null;
  planName: string | null;
  planAccent: ApiSubscriptionPlanAccent | null;
  planId: string | null;
  subscriptionStatus: ApiOrganisationSubscriptionStatus | null;
  billingCycle: string | null;
  billingCycleNormalized: "Monthly" | "Annually" | null;
  subscriptionStartDate: string | null;
  subscriptionRenewsAt: string | null;
  subscriptionLastPaymentAt: string | null;
  subscriptionAutoRenew: boolean;
  trialPeriod: string | null;
  employeeAllowance: number | null;
  seatsUsed: number;
  amount: number | null;
  currency: string;
  createdAt: string;
  updatedAt: string;
};

export type ApiCompanySubscriptionStats = {
  total: number;
  active: number;
  trial: number;
  pastDue: number;
  cancelled: number;
  pendingPayment: number;
  estimatedMrr: number;
};

export type ListCompanySubscriptionsResponse = {
  items: ApiCompanySubscription[];
  stats: ApiCompanySubscriptionStats;
};

export type UpdateCompanySubscriptionPayload = {
  subscriptionPlan?: string;
  subscriptionStatus?: ApiOrganisationSubscriptionStatus;
  billingCycle?: string;
  subscriptionStartDate?: string | null;
  subscriptionRenewsAt?: string | null;
  trialPeriod?: string | null;
  employeeAllowance?: number | null;
  subscriptionAutoRenew?: boolean;
};

export async function listCompanySubscriptions(params?: {
  search?: string;
  plan?: string;
  status?: ApiOrganisationSubscriptionStatus;
  billingCycle?: string;
}) {
  const query = new URLSearchParams();
  if (params?.search?.trim()) query.set("search", params.search.trim());
  if (params?.plan) query.set("plan", params.plan);
  if (params?.status) query.set("status", params.status);
  if (params?.billingCycle) query.set("billingCycle", params.billingCycle);
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiFetch<ListCompanySubscriptionsResponse>(
    `/organisations/subscriptions${suffix}`,
    { method: "GET" },
    "Unable to load company subscriptions.",
  );
}

export async function updateCompanySubscription(
  organisationId: string,
  payload: UpdateCompanySubscriptionPayload,
) {
  return apiFetch<ApiCompanySubscription>(
    `/organisations/${organisationId}/subscription`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
    "Unable to update subscription.",
  );
}

export async function cancelCompanySubscription(organisationId: string) {
  return apiFetch<ApiCompanySubscription>(
    `/organisations/${organisationId}/subscription/cancel`,
    { method: "POST" },
    "Unable to cancel subscription.",
  );
}

export async function reactivateCompanySubscription(organisationId: string) {
  return apiFetch<ApiCompanySubscription>(
    `/organisations/${organisationId}/subscription/reactivate`,
    { method: "POST" },
    "Unable to reactivate subscription.",
  );
}

export async function markCompanySubscriptionPaid(organisationId: string) {
  return apiFetch<ApiCompanySubscription>(
    `/organisations/${organisationId}/subscription/mark-paid`,
    { method: "POST" },
    "Unable to mark subscription as paid.",
  );
}

export type ApiPlatformIntegrationVisibility =
  | "visible"
  | "hidden"
  | "coming_soon";

export type ApiPlatformIntegrationConfig = {
  kind?: string;
  providerType?: string;
  importTargets?: string[];
  googleClientId?: string;
  googleClientSecret?: string;
};

export type ApiPlatformIntegration = {
  id: string;
  name: string;
  slug: string;
  provider: string;
  category: string;
  description: string;
  visibility: ApiPlatformIntegrationVisibility;
  initials: string;
  accent: string;
  logoKey: string | null;
  logoUrl: string | null;
  features: string[];
  planAccess: string[];
  docsUrl: string;
  notes: string;
  sortOrder: number;
  companiesConnected: number;
  createdAt: string;
  updatedAt: string;
  config?: ApiPlatformIntegrationConfig;
};

export type SignedCloudinaryUpload = {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  resourceType: string;
};

export async function signPlatformIntegrationLogoUpload() {
  return apiFetch<SignedCloudinaryUpload>(
    "/platform/integrations/logo/sign",
    { method: "POST", body: JSON.stringify({}) },
    "Unable to prepare logo upload.",
  );
}

export async function listPlatformIntegrations(params?: {
  search?: string;
  category?: string;
  visibility?: ApiPlatformIntegrationVisibility;
}) {
  const query = new URLSearchParams();
  if (params?.search?.trim()) query.set("search", params.search.trim());
  if (params?.category) query.set("category", params.category);
  if (params?.visibility) query.set("visibility", params.visibility);
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiFetch<ApiPlatformIntegration[]>(
    `/platform/integrations${suffix}`,
    { method: "GET" },
    "Unable to load integrations.",
  );
}

export async function createPlatformIntegration(payload: {
  name: string;
  slug?: string;
  provider: string;
  category: string;
  description?: string;
  visibility?: ApiPlatformIntegrationVisibility;
  initials?: string;
  accent?: string;
  logoKey?: string | null;
  logoUrl?: string | null;
  features?: string[];
  planAccess?: string[];
  docsUrl?: string;
  notes?: string;
  sortOrder?: number;
  config?: ApiPlatformIntegrationConfig;
}) {
  return apiFetch<ApiPlatformIntegration>(
    "/platform/integrations",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to create integration.",
  );
}

export async function updatePlatformIntegration(
  id: string,
  payload: {
    name?: string;
    slug?: string;
    provider?: string;
    category?: string;
    description?: string;
    visibility?: ApiPlatformIntegrationVisibility;
    initials?: string;
    accent?: string;
    logoKey?: string | null;
    logoUrl?: string | null;
    features?: string[];
    planAccess?: string[];
    docsUrl?: string;
    notes?: string;
    sortOrder?: number;
    config?: ApiPlatformIntegrationConfig;
  },
) {
  return apiFetch<ApiPlatformIntegration>(
    `/platform/integrations/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
    "Unable to update integration.",
  );
}

export async function deletePlatformIntegration(id: string) {
  return apiFetch<{ id: string; deleted: true }>(
    `/platform/integrations/${id}`,
    { method: "DELETE" },
    "Unable to delete integration.",
  );
}

export type ApiPlatformInvoiceStatus =
  | "draft"
  | "open"
  | "overdue"
  | "paid"
  | "void";

export type ApiPlatformInvoice = {
  id: string;
  invoiceNumber: string;
  organisationId: string;
  organisationName: string | null;
  organisationEmail: string | null;
  organisationSlug: string | null;
  organisationInitials: string | null;
  primaryColour: string | null;
  secondaryColour: string | null;
  subscriptionPlan: string | null;
  planName: string | null;
  planAccent: ApiSubscriptionPlanAccent | null;
  billingCycle: string | null;
  billingCycleNormalized: "Monthly" | "Annually" | null;
  amount: number;
  currency: string;
  status: ApiPlatformInvoiceStatus;
  issuedAt: string;
  dueAt: string;
  paidAt: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  periodLabel: string | null;
  notes: string | null;
  reminderSentAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ApiPlatformInvoiceStats = {
  total: number;
  paidCount: number;
  paidTotal: number;
  openCount: number;
  overdueCount: number;
  outstanding: number;
  draftCount: number;
  voidCount: number;
};

export type ListPlatformInvoicesResponse = {
  items: ApiPlatformInvoice[];
  stats: ApiPlatformInvoiceStats;
};

export type CreatePlatformInvoicePayload = {
  organisationId: string;
  subscriptionPlan?: string;
  billingCycle?: string;
  amount?: number;
  status?: ApiPlatformInvoiceStatus;
  issuedAt?: string;
  dueAt?: string;
  periodStart?: string;
  periodEnd?: string;
  periodLabel?: string;
  notes?: string;
};

export async function listPlatformInvoices(params?: {
  status?: ApiPlatformInvoiceStatus;
  plan?: string;
  organisationId?: string;
  search?: string;
  page?: number;
  limit?: number;
}) {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.plan) query.set("plan", params.plan);
  if (params?.organisationId) query.set("organisationId", params.organisationId);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  if (params?.page) query.set("page", String(params.page));
  if (params?.limit) query.set("limit", String(params.limit));
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiFetch<ListPlatformInvoicesResponse & { meta?: ApiPaginationMeta }>(
    `/platform/invoices${suffix}`,
    { method: "GET" },
    "Unable to load platform invoices.",
  );
}

export async function createPlatformInvoice(
  payload: CreatePlatformInvoicePayload,
) {
  return apiFetch<ApiPlatformInvoice>(
    "/platform/invoices",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to create invoice.",
  );
}

export async function issuePlatformInvoice(id: string) {
  return apiFetch<ApiPlatformInvoice>(
    `/platform/invoices/${id}/issue`,
    { method: "POST" },
    "Unable to issue invoice.",
  );
}

export async function markPlatformInvoicePaid(id: string) {
  return apiFetch<ApiPlatformInvoice>(
    `/platform/invoices/${id}/mark-paid`,
    { method: "POST" },
    "Unable to mark invoice as paid.",
  );
}

export async function voidPlatformInvoice(id: string) {
  return apiFetch<ApiPlatformInvoice>(
    `/platform/invoices/${id}/void`,
    { method: "POST" },
    "Unable to void invoice.",
  );
}

export async function remindPlatformInvoice(id: string) {
  return apiFetch<
    ApiPlatformInvoice & { reminderSent?: boolean; reminderEmail?: string }
  >(
    `/platform/invoices/${id}/remind`,
    { method: "POST" },
    "Unable to send invoice reminder.",
  );
}

export type ApiVerificationDocument = {
  id: string;
  documentType:
    | "certificate_of_incorporation"
    | "proof_of_address"
    | "tax_identification"
    | "director_id"
    | "other";
  documentLabel: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  status: "pending" | "accepted" | "rejected";
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
};

export async function listVerificationDocuments(organisationId: string) {
  return apiFetch<{ items: ApiVerificationDocument[] }>(
    `/platform/organisations/${organisationId}/verification-documents`,
    { method: "GET" },
    "Unable to load verification documents.",
  );
}

export async function getVerificationDocumentCounts() {
  return apiFetch<Record<string, number>>(
    "/platform/verification-documents/counts",
    { method: "GET" },
    "Unable to load document counts.",
  );
}

export async function reviewVerificationDocument(
  organisationId: string,
  documentId: string,
  payload: { status: "accepted" | "rejected"; reviewNote?: string },
) {
  return apiFetch<ApiVerificationDocument>(
    `/platform/organisations/${organisationId}/verification-documents/${documentId}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to review document.",
  );
}

export async function openVerificationDocument(
  organisationId: string,
  documentId: string,
) {
  const response = await sessionFetch(
    `/platform/organisations/${organisationId}/verification-documents/${documentId}/file`,
    { method: "GET" },
  );
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new Error(extractErrorMessage(data, "Unable to open document."));
  }
  const url = URL.createObjectURL(await response.blob());
  window.open(url, "_blank", "noopener");
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export async function downloadPlatformInvoicePdf(id: string, fileName?: string) {
  const response = await sessionFetch(`/platform/invoices/${id}/pdf`, {
    method: "GET",
  });

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new Error(
      extractErrorMessage(data, "Unable to download invoice PDF."),
    );
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName || `Invoice-${id}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function deletePlatformInvoice(id: string) {
  return apiFetch<{ id: string; deleted: true }>(
    `/platform/invoices/${id}`,
    { method: "DELETE" },
    "Unable to delete invoice.",
  );
}

export type ApiPlatformPaymentStatus =
  | "successful"
  | "pending"
  | "failed"
  | "refunded";

export type ApiPlatformPaymentMethod =
  | "card"
  | "bank_transfer"
  | "paystack"
  | "flutterwave"
  | "bachs";

export type ApiPlatformPayment = {
  id: string;
  reference: string;
  organisationId: string;
  organisationName: string | null;
  organisationEmail: string | null;
  organisationSlug: string | null;
  organisationInitials: string | null;
  primaryColour: string | null;
  secondaryColour: string | null;
  invoiceId: string | null;
  invoiceNumber: string | null;
  amount: number;
  currency: string;
  status: ApiPlatformPaymentStatus;
  method: ApiPlatformPaymentMethod;
  methodLabel: string;
  channel: string;
  processedAt: string;
  failureReason: string | null;
  refundedAt: string | null;
  providerReference: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
};

export type ApiPlatformPaymentStats = {
  total: number;
  successfulCount: number;
  successfulVolume: number;
  pendingCount: number;
  failedCount: number;
  refundedCount: number;
  refundedVolume: number;
};

export type ListPlatformPaymentsResponse = {
  items: ApiPlatformPayment[];
  stats: ApiPlatformPaymentStats;
};

export type CreatePlatformPaymentPayload = {
  organisationId: string;
  invoiceId?: string;
  amount?: number;
  method?: ApiPlatformPaymentMethod;
  channel?: string;
  status?: ApiPlatformPaymentStatus;
  failureReason?: string;
  providerReference?: string;
  reference?: string;
};

export async function listPlatformPayments(params?: {
  status?: ApiPlatformPaymentStatus;
  method?: ApiPlatformPaymentMethod;
  organisationId?: string;
  invoiceId?: string;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.method) query.set("method", params.method);
  if (params?.organisationId) query.set("organisationId", params.organisationId);
  if (params?.invoiceId) query.set("invoiceId", params.invoiceId);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiFetch<ListPlatformPaymentsResponse>(
    `/platform/payments${suffix}`,
    { method: "GET" },
    "Unable to load payments.",
  );
}

export async function createPlatformPayment(
  payload: CreatePlatformPaymentPayload,
) {
  return apiFetch<ApiPlatformPayment>(
    "/platform/payments",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to create payment.",
  );
}

export async function markPlatformPaymentSuccessful(id: string) {
  return apiFetch<ApiPlatformPayment>(
    `/platform/payments/${id}/mark-successful`,
    { method: "POST" },
    "Unable to mark payment successful.",
  );
}

export async function markPlatformPaymentFailed(
  id: string,
  payload?: { failureReason?: string },
) {
  return apiFetch<ApiPlatformPayment>(
    `/platform/payments/${id}/mark-failed`,
    {
      method: "POST",
      body: JSON.stringify(payload ?? {}),
    },
    "Unable to mark payment failed.",
  );
}

export async function refundPlatformPayment(id: string) {
  return apiFetch<ApiPlatformPayment>(
    `/platform/payments/${id}/refund`,
    { method: "POST" },
    "Unable to refund payment.",
  );
}

export async function retryPlatformPayment(id: string) {
  return apiFetch<ApiPlatformPayment>(
    `/platform/payments/${id}/retry`,
    { method: "POST" },
    "Unable to retry payment.",
  );
}

export type ApiRevenueAnalyticsPeriod = "7d" | "30d" | "90d" | "12m";

export type ApiRevenueAnalyticsResponse = {
  period: ApiRevenueAnalyticsPeriod;
  currency: string;
  generatedAt: string;
  kpis: {
    mrr: number;
    arr: number;
    periodRevenue: number;
    periodRefunds: number;
    periodNet: number;
    arpu: number;
    churnRate: number;
    activeSubscriptions: number;
    growthLabel: string;
  };
  trend: Array<{
    label: string;
    revenue: number;
    refunds: number;
    net: number;
  }>;
  planMix: Array<{
    name: string;
    value: number;
    subscribers: number;
    color: string;
  }>;
  collectionMix: Array<{
    name: string;
    value: number;
    color: string;
  }>;
  topCompanies: Array<{
    id: string;
    name: string;
    initials: string;
    accent: string;
    plan: string;
    planSlug: string | null;
    planAccent: ApiSubscriptionPlanAccent | null;
    mrr: number;
    paidVolume: number;
    status: ApiOrganisationSubscriptionStatus | null;
  }>;
};

export async function getRevenueAnalytics(
  period: ApiRevenueAnalyticsPeriod = "30d",
) {
  const query = new URLSearchParams({ period });
  return apiFetch<ApiRevenueAnalyticsResponse>(
    `/platform/revenue-analytics?${query.toString()}`,
    { method: "GET" },
    "Unable to load revenue analytics.",
  );
}

export type ApiUsageConsumptionPeriod = "7d" | "30d" | "90d";

export type ApiUsageHealth = "Healthy" | "Near limit" | "Over limit";

export type ApiUsageConsumptionResponse = {
  period: ApiUsageConsumptionPeriod;
  generatedAt: string;
  kpis: {
    companies: number;
    seatsUsed: number;
    seatsAllowance: number;
    apiCalls: number;
    nearLimit: number;
    overLimit: number;
  };
  trend: Array<{
    label: string;
    seats: number;
    apiCalls: number;
  }>;
  companies: Array<{
    id: string;
    companyId: string;
    companyName: string;
    initials: string;
    accent: string;
    plan: string;
    planSlug: string | null;
    seatsUsed: number;
    seatsAllowance: number;
    storageUsedMb: number;
    storageAllowanceMb: number;
    apiCalls: number;
    apiAllowance: number;
    aiCreditsUsed: number;
    aiCreditsAllowance: number;
    health: ApiUsageHealth;
  }>;
};

export async function getUsageConsumption(
  period: ApiUsageConsumptionPeriod = "30d",
) {
  const query = new URLSearchParams({ period });
  return apiFetch<ApiUsageConsumptionResponse>(
    `/platform/usage-consumption?${query.toString()}`,
    { method: "GET" },
    "Unable to load usage consumption.",
  );
}

export async function getOrganisation(id: string) {
  return apiFetch<ApiOrganisation>(
    `/organisations/${id}`,
    { method: "GET" },
    "Unable to load company.",
  );
}

export type ApiOrganisationEntitlement = {
  planSlug: string | null;
  subscriptionStatus: string | null;
  modules: string[];
  planModules: string[];
  companyDisabledModules: string[];
  gatedModulesLocked: boolean;
  catalog: Array<{
    id: string;
    label: string;
    description: string;
    planGated: boolean;
    enabled: boolean;
  }>;
  limits?: {
    employeeAllowance: number;
    maxApiKeys: number;
    maxWebhooks: number;
  };
  usage?: {
    seatsUsed: number;
    apiKeysUsed: number;
    webhooksUsed: number;
  };
};

export async function getOrganisationEntitlements(organisationId: string) {
  return apiFetch<ApiOrganisationEntitlement>(
    `/organisations/${organisationId}/entitlements`,
    { method: "GET" },
    "Unable to load company entitlements.",
  );
}

export async function updateOrganisation(
  id: string,
  payload: UpdateOrganisationPayload,
) {
  return apiFetch<ApiOrganisation>(
    `/organisations/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
    "Unable to update company.",
  );
}

export async function createOrganisation(payload: CreateOrganisationPayload) {
  return apiFetch<CreateOrganisationResponse>(
    "/organisations",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to create company.",
  );
}

export async function saveOrganisationDraft(
  payload: SaveOrganisationDraftPayload,
  draftId?: string,
) {
  if (draftId) {
    return apiFetch<{ organisation: ApiOrganisation }>(
      `/organisations/drafts/${draftId}`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      },
      "Unable to save draft.",
    );
  }

  return apiFetch<{ organisation: ApiOrganisation }>(
    "/organisations/drafts",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to save draft.",
  );
}

export async function publishOrganisation(
  id: string,
  payload: CreateOrganisationPayload,
) {
  return apiFetch<CreateOrganisationResponse>(
    `/organisations/${id}/publish`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to publish company.",
  );
}

export async function suspendOrganisation(id: string) {
  return apiFetch<ApiOrganisation>(
    `/organisations/${id}/suspend`,
    { method: "POST" },
    "Unable to suspend company.",
  );
}

export async function deactivateOrganisation(id: string) {
  return apiFetch<ApiOrganisation>(
    `/organisations/${id}/deactivate`,
    { method: "POST" },
    "Unable to deactivate company.",
  );
}

export async function activateOrganisation(id: string) {
  return apiFetch<ApiOrganisation>(
    `/organisations/${id}/activate`,
    { method: "POST" },
    "Unable to activate company.",
  );
}

export async function deleteOrganisation(id: string) {
  return apiFetch<{ id: string; deleted: true }>(
    `/organisations/${id}`,
    { method: "DELETE" },
    "Unable to delete company.",
  );
}

export type ApiOrganisationActivityItem = {
  id: string;
  action: string;
  actorName?: string | null;
  actorEmail?: string | null;
  entityType?: string | null;
  entityId?: string | null;
  createdAt: string;
  metadata?: Record<string, unknown> | null;
};

export async function listOrganisationActivity(
  id: string,
  limit = 25,
): Promise<{ items: ApiOrganisationActivityItem[] }> {
  return apiFetch<{ items: ApiOrganisationActivityItem[] }>(
    `/organisations/${id}/activity?limit=${limit}`,
    { method: "GET" },
    "Unable to load company activity.",
  );
}

export type ApiOrganisationBillingHistoryItem = {
  id: string;
  invoiceNumber?: string | null;
  amount: number;
  currency: string;
  status: string;
  issuedAt?: string | null;
  dueDate?: string | null;
  paidAt?: string | null;
};

export async function listOrganisationBillingHistory(
  id: string,
): Promise<{ items: ApiOrganisationBillingHistoryItem[] }> {
  return apiFetch<{ items: ApiOrganisationBillingHistoryItem[] }>(
    `/organisations/${id}/billing-history`,
    { method: "GET" },
    "Unable to load billing history.",
  );
}

export type ApiInviteStatus =
  | "pending"
  | "accepted"
  | "expired"
  | "revoked";

export type ApiInvite = {
  id: string;
  email: string;
  role: string;
  status: ApiInviteStatus;
  firstName: string | null;
  lastName: string | null;
  organisationId: string | null;
  organisationName: string | null;
  expiresAt: string;
  acceptedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ApiInviteStats = {
  pending: number;
  accepted: number;
  expired: number;
  revoked: number;
  sent: number;
};

export type ListInvitesResponse = {
  items: ApiInvite[];
  stats: ApiInviteStats;
};

export async function listInvites(params?: {
  status?: ApiInviteStatus;
  organisationId?: string;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.organisationId) query.set("organisationId", params.organisationId);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiFetch<ListInvitesResponse>(
    `/users/invites${suffix}`,
    { method: "GET" },
    "Unable to load invites.",
  );
}

export type ResendInviteResponse = ApiInvite & {
  inviteToken?: string;
  inviteUrl?: string;
};

export async function resendInvite(id: string) {
  return apiFetch<ResendInviteResponse>(
    `/users/invites/${id}/resend`,
    { method: "POST" },
    "Unable to resend invite.",
  );
}

export async function createInvite(payload: {
  email: string;
  role: string;
  firstName?: string;
  lastName?: string;
}) {
  return apiFetch<ResendInviteResponse>(
    "/users/invites",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to send invite.",
  );
}

export async function acceptInviteRequest(payload: {
  token: string;
  password: string;
  firstName?: string;
  lastName?: string;
}) {
  return apiFetch<LoginSuccess>(
    "/auth/invites/accept",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to set password.",
  );
}

export type ApiPlatformRole = {
  id: string;
  code: string;
  name: string;
  description: string;
  kind: "system" | "custom";
  status: "active" | "inactive";
  memberCount: number;
  permissionIds: string[];
  updatedAt: string;
};

export type ApiPlatformStaff = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  roleId: string;
  roleCode: string;
  roleName: string;
  status: "active" | "invited" | "suspended";
  lastActive: string;
  invitedAt: string;
  pendingInviteId: string | null;
};

export type ApiPlatformPermissionDef = {
  id: string;
  label: string;
  description: string;
  group: string;
};

export async function listPlatformStaff() {
  return apiFetch<{ items: ApiPlatformStaff[] }>(
    "/platform/staff",
    { method: "GET" },
    "Unable to load admin staff.",
  );
}

export async function updatePlatformStaff(
  id: string,
  payload: { status?: "active" | "disabled"; roleCode?: string },
) {
  return apiFetch<ApiPlatformStaff>(
    `/platform/staff/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update staff.",
  );
}

export async function removePlatformStaff(id: string) {
  return apiFetch<{ id: string; deleted: true }>(
    `/platform/staff/${id}`,
    { method: "DELETE" },
    "Unable to remove staff.",
  );
}

export async function listPlatformRoles() {
  return apiFetch<{ items: ApiPlatformRole[] }>(
    "/platform/roles",
    { method: "GET" },
    "Unable to load roles.",
  );
}

export async function createPlatformRole(payload: {
  name: string;
  description?: string;
  status?: "active" | "inactive";
  permissionCodes: string[];
}) {
  return apiFetch<ApiPlatformRole>(
    "/platform/roles",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to create role.",
  );
}

export async function updatePlatformRole(
  id: string,
  payload: {
    name?: string;
    description?: string;
    status?: "active" | "inactive";
    permissionCodes?: string[];
  },
) {
  return apiFetch<ApiPlatformRole>(
    `/platform/roles/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update role.",
  );
}

export async function deletePlatformRole(id: string) {
  return apiFetch<{ id: string; deleted: true }>(
    `/platform/roles/${id}`,
    { method: "DELETE" },
    "Unable to delete role.",
  );
}

export async function listPlatformPermissions() {
  return apiFetch<{
    groups: { id: string; label: string }[];
    items: ApiPlatformPermissionDef[];
  }>(
    "/platform/permissions",
    { method: "GET" },
    "Unable to load permissions.",
  );
}

export type ApiPlatformActivityItem = {
  id: string;
  action: string;
  title: string;
  detail: string | null;
  organisationId: string | null;
  organisationName: string | null;
  actorUserId: string | null;
  actorName: string | null;
  actorEmail: string | null;
  createdAt: string;
};

export type ListPlatformActivityResponse = {
  items: ApiPlatformActivityItem[];
};

export async function listPlatformActivity(params?: { limit?: number }) {
  const query = new URLSearchParams();
  if (params?.limit) query.set("limit", String(params.limit));
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiFetch<ListPlatformActivityResponse>(
    `/platform/activity${suffix}`,
    { method: "GET" },
    "Unable to load recent activity.",
  );
}

export type ApiAnnouncementStatus =
  | "draft"
  | "scheduled"
  | "published"
  | "archived";

export type ApiAnnouncementPriority = "info" | "important" | "critical";

export type ApiAnnouncementAudience =
  | "all_companies"
  | "active_companies"
  | "trial_companies"
  | "past_due_companies"
  | "custom";

export type ApiAnnouncementChannel =
  | "in_app"
  | "email"
  | "in_app_and_email";

export type ApiAnnouncement = {
  id: string;
  title: string;
  summary: string;
  body: string;
  status: ApiAnnouncementStatus;
  priority: ApiAnnouncementPriority;
  audience: ApiAnnouncementAudience;
  targetOrganisationId: string | null;
  targetOrganisationName: string | null;
  channel: ApiAnnouncementChannel;
  authorUserId: string | null;
  authorName: string | null;
  publishAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ApiAnnouncementStats = {
  total: number;
  published: number;
  scheduled: number;
  drafts: number;
  archived: number;
};

export type ListPlatformAnnouncementsResponse = {
  items: ApiAnnouncement[];
  stats: ApiAnnouncementStats;
};

export type CreateAnnouncementPayload = {
  title: string;
  summary: string;
  body: string;
  status?: ApiAnnouncementStatus;
  priority?: ApiAnnouncementPriority;
  audience?: ApiAnnouncementAudience;
  targetOrganisationId?: string;
  channel?: ApiAnnouncementChannel;
  publishAt?: string | null;
  expiresAt?: string | null;
};

export type UpdateAnnouncementPayload = Partial<CreateAnnouncementPayload>;

export async function listPlatformAnnouncements(params?: {
  status?: ApiAnnouncementStatus;
  priority?: ApiAnnouncementPriority;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.priority) query.set("priority", params.priority);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiFetch<ListPlatformAnnouncementsResponse>(
    `/platform/announcements${suffix}`,
    { method: "GET" },
    "Unable to load announcements.",
  );
}

export async function createPlatformAnnouncement(
  payload: CreateAnnouncementPayload,
) {
  return apiFetch<ApiAnnouncement>(
    "/platform/announcements",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to create announcement.",
  );
}

export async function updatePlatformAnnouncement(
  id: string,
  payload: UpdateAnnouncementPayload,
) {
  return apiFetch<ApiAnnouncement>(
    `/platform/announcements/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
    "Unable to update announcement.",
  );
}

export async function publishPlatformAnnouncement(id: string) {
  return apiFetch<ApiAnnouncement>(
    `/platform/announcements/${id}/publish`,
    { method: "POST" },
    "Unable to publish announcement.",
  );
}

export async function archivePlatformAnnouncement(id: string) {
  return apiFetch<ApiAnnouncement>(
    `/platform/announcements/${id}/archive`,
    { method: "POST" },
    "Unable to archive announcement.",
  );
}

export async function deletePlatformAnnouncement(id: string) {
  return apiFetch<{ id: string; deleted: true }>(
    `/platform/announcements/${id}`,
    { method: "DELETE" },
    "Unable to delete announcement.",
  );
}

export type ApiDirectoryUser = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  status: string;
  organisationId: string | null;
  isPlatformUser: boolean;
};

export async function listDirectoryUsers() {
  return apiFetch<ApiDirectoryUser[]>(
    "/users",
    { method: "GET" },
    "Unable to load users.",
  );
}

export type ApiSupportTicketType = "support" | "complaint";

export type ApiSupportTicketStatus =
  | "open"
  | "in_progress"
  | "waiting_on_company"
  | "resolved"
  | "closed";

export type ApiSupportTicketPriority = "low" | "medium" | "high" | "urgent";

export type ApiSupportTicketCategory =
  | "billing"
  | "access"
  | "verification"
  | "technical"
  | "account"
  | "other";

export type ApiSupportTicketAttachment = {
  fileName: string;
  mimeType: string | null;
  fileSize: number | null;
  downloadPath: string;
};

export type ApiSupportTicketNote = {
  id: string;
  authorName: string;
  body: string;
  internal: boolean;
  fromCompany: boolean;
  createdAt: string;
  attachment: ApiSupportTicketAttachment | null;
};

export type ApiSupportTicket = {
  id: string;
  reference: string;
  type: ApiSupportTicketType;
  subject: string;
  description: string;
  status: ApiSupportTicketStatus;
  priority: ApiSupportTicketPriority;
  category: ApiSupportTicketCategory;
  organisationId: string;
  organisationName: string | null;
  organisationInitials: string | null;
  primaryColour: string | null;
  requesterName: string;
  requesterEmail: string;
  assigneeUserId: string | null;
  assigneeName: string | null;
  createdAt: string;
  updatedAt: string;
  notes: ApiSupportTicketNote[];
};

export type ApiSupportTicketStats = {
  total: number;
  open: number;
  inProgress: number;
  urgent: number;
  resolved: number;
  unread?: number;
};

export type ListSupportTicketsResponse = {
  items: ApiSupportTicket[];
  stats: ApiSupportTicketStats;
};

export type CreateSupportTicketPayload = {
  type: ApiSupportTicketType;
  subject: string;
  description: string;
  priority?: ApiSupportTicketPriority;
  category?: ApiSupportTicketCategory;
  organisationId: string;
  requesterName: string;
  requesterEmail: string;
  assigneeUserId?: string;
};

export type UpdateSupportTicketPayload = {
  subject?: string;
  description?: string;
  status?: ApiSupportTicketStatus;
  priority?: ApiSupportTicketPriority;
  category?: ApiSupportTicketCategory;
  assigneeUserId?: string | null;
};

export async function getSupportTicketsStats() {
  return apiFetch<{ open: number; urgent: number; unread: number }>(
    "/platform/support-tickets/stats",
    { method: "GET" },
    "Unable to load support ticket stats.",
  );
}

export async function markSupportTicketNotificationsRead(ticketId: string) {
  return apiFetch<{ updated: number; unread: number }>(
    `/notifications/support-tickets/${ticketId}/mark-read`,
    { method: "POST" },
    "Unable to mark support ticket notifications as read.",
  );
}

export async function listSupportTickets(params?: {
  type?: ApiSupportTicketType;
  status?: ApiSupportTicketStatus;
  priority?: ApiSupportTicketPriority;
  category?: ApiSupportTicketCategory;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.type) query.set("type", params.type);
  if (params?.status) query.set("status", params.status);
  if (params?.priority) query.set("priority", params.priority);
  if (params?.category) query.set("category", params.category);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiFetch<ListSupportTicketsResponse>(
    `/platform/support-tickets${suffix}`,
    { method: "GET" },
    "Unable to load support tickets.",
  );
}

export async function createSupportTicket(payload: CreateSupportTicketPayload) {
  return apiFetch<ApiSupportTicket>(
    "/platform/support-tickets",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to create support ticket.",
  );
}

export async function updateSupportTicket(
  id: string,
  payload: UpdateSupportTicketPayload,
) {
  return apiFetch<ApiSupportTicket>(
    `/platform/support-tickets/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
    "Unable to update support ticket.",
  );
}

export async function addSupportTicketNote(
  id: string,
  payload: { body?: string; internal?: boolean; attachment?: File | null },
) {
  const form = new FormData();
  if (payload.body?.trim()) form.append("body", payload.body.trim());
  if (payload.internal !== undefined) {
    form.append("internal", String(payload.internal));
  }
  if (payload.attachment) form.append("attachment", payload.attachment);

  return apiFetch<ApiSupportTicket>(
    `/platform/support-tickets/${id}/notes`,
    {
      method: "POST",
      body: form,
    },
    "Unable to add note.",
  );
}

export type ApiInAppNotification = {
  id: string;
  type: string;
  title: string;
  body: string;
  data: Record<string, unknown>;
  organisationId: string | null;
  readAt: string | null;
  createdAt: string;
};

export type ListInAppNotificationsResponse = {
  items: ApiInAppNotification[];
};

export async function getNotificationsUnreadCount() {
  return apiFetch<{ count: number }>(
    "/notifications/unread-count",
    { method: "GET" },
    "Unable to load notification count.",
  );
}

export async function listInAppNotifications(params?: { unreadOnly?: boolean }) {
  const query = new URLSearchParams();
  if (params?.unreadOnly) query.set("unreadOnly", "true");
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiFetch<ListInAppNotificationsResponse>(
    `/notifications${suffix}`,
    { method: "GET" },
    "Unable to load notifications.",
  );
}

export async function markInAppNotificationRead(id: string) {
  return apiFetch<ApiInAppNotification>(
    `/notifications/${id}/read`,
    { method: "POST" },
    "Unable to mark notification as read.",
  );
}

export async function markAllInAppNotificationsRead() {
  return apiFetch<{ updated: number }>(
    "/notifications/read-all",
    { method: "POST" },
    "Unable to mark notifications as read.",
  );
}

export async function downloadSupportAttachment(
  downloadPath: string,
  fileName: string,
) {
  const response = await sessionFetch(downloadPath, { method: "GET" });

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new Error(
      extractErrorMessage(data, "Unable to download attachment."),
    );
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export type ApiEmployeeStatus = "active" | "inactive" | "terminated";
export type ApiEmployeeCategory = "internal" | "outsourced" | "candidate";

export type ApiPlatformEmployee = {
  id: string;
  employeeNumber: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  category: ApiEmployeeCategory;
  status: ApiEmployeeStatus;
  jobTitle: string | null;
  hireDate: string | null;
  hasWorkvaleAccount: boolean;
  organisationId: string;
  organisationName: string | null;
  organisationCountry: string | null;
  organisationState: string | null;
  activeDeployment: {
    id: string;
    clientId: string;
    clientName: string | null;
    departmentId: string | null;
    departmentName: string | null;
    locationId: string | null;
    locationName: string | null;
    startDate: string;
  } | null;
  createdAt: string;
  updatedAt: string;
};

export type ApiPlatformEmployeeDetail = ApiPlatformEmployee & {
  documents: {
    id: string;
    name: string;
    type: string;
    uploadedAt: string;
  }[];
  deployments: {
    id: string;
    status: string;
    clientId: string;
    clientName: string | null;
    departmentName: string | null;
    locationName: string | null;
    startDate: string;
    endDate: string | null;
  }[];
};

export type ApiPlatformEmployeeStats = {
  total: number;
  active: number;
  inactive: number;
  terminated: number;
  internal: number;
  outsourced: number;
};

export async function listPlatformEmployees(params?: {
  organisationId?: string;
  status?: ApiEmployeeStatus;
  category?: ApiEmployeeCategory;
  search?: string;
  undeployed?: boolean;
}) {
  const query = new URLSearchParams();
  if (params?.organisationId) query.set("organisationId", params.organisationId);
  if (params?.status) query.set("status", params.status);
  if (params?.category) query.set("category", params.category);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  if (params?.undeployed) query.set("undeployed", "true");
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiFetch<{
    items: ApiPlatformEmployee[];
    stats: ApiPlatformEmployeeStats;
  }>(
    `/platform/employees${suffix}`,
    { method: "GET" },
    "Unable to load employees.",
  );
}

export async function getPlatformEmployee(id: string) {
  return apiFetch<ApiPlatformEmployeeDetail>(
    `/platform/employees/${id}`,
    { method: "GET" },
    "Unable to load employee.",
  );
}

export type ApiAuditLogItem = {
  id: string;
  action: string;
  title: string;
  detail: string | null;
  entityType: string | null;
  entityId: string | null;
  organisationId: string | null;
  organisationName: string | null;
  actorUserId: string | null;
  actorName: string | null;
  actorEmail: string | null;
  metadata?: Record<string, unknown>;
  createdAt: string;
};

export async function listPlatformAuditLogs(params?: {
  search?: string;
  action?: string;
  entityType?: string;
  organisationId?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}) {
  const query = new URLSearchParams();
  if (params?.search?.trim()) query.set("search", params.search.trim());
  if (params?.action?.trim()) query.set("action", params.action.trim());
  if (params?.entityType?.trim()) query.set("entityType", params.entityType.trim());
  if (params?.organisationId) query.set("organisationId", params.organisationId);
  if (params?.from) query.set("from", params.from);
  if (params?.to) query.set("to", params.to);
  if (params?.page) query.set("page", String(params.page));
  if (params?.limit) query.set("limit", String(params.limit));
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiFetch<{ items: ApiAuditLogItem[]; meta: ApiPaginationMeta }>(
    `/platform/audit-logs${suffix}`,
    { method: "GET" },
    "Unable to load audit logs.",
  );
}

export async function downloadPlatformAuditLogsCsv(params?: {
  search?: string;
  action?: string;
  entityType?: string;
  organisationId?: string;
  from?: string;
  to?: string;
}) {
  const query = new URLSearchParams();
  if (params?.search?.trim()) query.set("search", params.search.trim());
  if (params?.action?.trim()) query.set("action", params.action.trim());
  if (params?.entityType?.trim()) query.set("entityType", params.entityType.trim());
  if (params?.organisationId) query.set("organisationId", params.organisationId);
  if (params?.from) query.set("from", params.from);
  if (params?.to) query.set("to", params.to);
  const suffix = query.toString() ? `?${query.toString()}` : "";

  const response = await sessionFetch(`/platform/audit-logs/export${suffix}`, {
    method: "GET",
  });
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new Error(extractErrorMessage(data, "Unable to export audit logs."));
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `workvale-platform-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export type ApiPlatformReportType = "companies" | "financial" | "payments";

export async function getPlatformReportsSummary() {
  return apiFetch<{
    companies: number;
    employees: number;
    invoicesCount: number;
    invoiceTotal: number;
    paymentsCount: number;
    paymentTotal: number;
    generatedAt: string;
  }>(
    "/platform/reports/summary",
    { method: "GET" },
    "Unable to load platform reports summary.",
  );
}

export async function downloadPlatformReport(
  report: ApiPlatformReportType,
  format: "csv" | "pdf",
) {
  const response = await sessionFetch(
    `/platform/reports/export?report=${encodeURIComponent(report)}&format=${encodeURIComponent(format)}`,
    { method: "GET" },
  );
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new Error(extractErrorMessage(data, "Unable to export report."));
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `workvale-platform-${report}-${new Date().toISOString().slice(0, 10)}.${format}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
