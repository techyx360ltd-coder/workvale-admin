import { API_BASE, ApiError, apiFetch, clearAdminSession, extractErrorMessage, refreshSessionOutcome, withAppHeaders } from "./client";
import type { ApiErrorBody } from "./client";
import type { ResendInviteResponse } from "./users";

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

/**
 * Current signed-in user, or null when the session is genuinely gone (401).
 * Other failures (network, 5xx, 429) throw, so callers don't mistake a
 * temporary outage for a signed-out user.
 */
export async function fetchAdminMe(): Promise<AdminMe | null> {
  let response = await fetch(`${API_BASE}/auth/me`, withAppHeaders());
  if (response.status === 401) {
    const outcome = await refreshSessionOutcome();
    if (outcome === "unavailable") {
      throw new ApiError("Unable to reach the server.", 503);
    }
    if (outcome === "ok") {
      response = await fetch(`${API_BASE}/auth/me`, withAppHeaders());
    }
  }
  if (response.status === 401) return null;
  if (!response.ok) {
    throw new ApiError("Unable to reach the server.", response.status);
  }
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

export interface ApiPlatformSession {
  id: string;
  userId: string;
  email: string;
  name: string;
  app: string;
  ip: string | null;
  location: string | null;
  userAgent: string | null;
  createdAt: string;
  lastUsedAt: string;
  expiresAt: string;
  current: boolean;
}

export async function listPlatformSessions() {
  return apiFetch<{ items: ApiPlatformSession[] }>("/platform/sessions", {
    method: "GET",
  });
}

export async function revokePlatformSession(sessionId: string) {
  return apiFetch<{ revoked: boolean; id: string }>(
    `/platform/sessions/${sessionId}`,
    { method: "DELETE" },
    "Unable to revoke session.",
  );
}

export async function getPlatformSecuritySettings<T = Record<string, unknown>>() {
  return apiFetch<T>("/platform/settings/security", { method: "GET" });
}

export async function updatePlatformSecuritySettings<
  T = Record<string, unknown>,
>(payload: Record<string, unknown>) {
  return apiFetch<T>(
    "/platform/settings/security",
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to save security settings.",
  );
}
