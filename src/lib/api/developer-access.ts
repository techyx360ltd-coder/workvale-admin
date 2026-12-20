import { apiFetch } from "./client";

export type ApiPlatformApiKeyStatus = "active" | "expired" | "revoked";

export interface ApiPlatformApiKey {
  id: string;
  organisationId: string;
  organisationName: string;
  name: string;
  keyPrefix: string;
  scopes: string[];
  status: ApiPlatformApiKeyStatus;
  lastUsedAt: string | null;
  expiresAt: string | null;
  revokedAt: string | null;
  createdAt: string;
  createdByEmail: string | null;
}

export interface ApiPlatformApiKeysResponse {
  stats: {
    total: number;
    active: number;
    expired: number;
    revoked: number;
  };
  items: ApiPlatformApiKey[];
}

export interface ApiPlatformWebhook {
  id: string;
  organisationId: string;
  organisationName: string;
  name: string;
  url: string;
  secretPrefix: string;
  events: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ApiPlatformWebhooksResponse {
  stats: {
    total: number;
    active: number;
    paused: number;
  };
  items: ApiPlatformWebhook[];
}

export type ApiWebhookDeliveryStatus = "pending" | "succeeded" | "failed";

export interface ApiPlatformWebhookDelivery {
  id: string;
  organisationId: string;
  organisationName: string;
  webhookId: string;
  webhookName: string;
  webhookUrl: string | null;
  event: string;
  status: ApiWebhookDeliveryStatus;
  attempts: number;
  lastResponseCode: number | null;
  lastError: string | null;
  nextRetryAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
}

export interface ApiPlatformWebhookDeliveriesResponse {
  stats: {
    total: number;
    succeeded: number;
    failed: number;
    pending: number;
  };
  items: ApiPlatformWebhookDelivery[];
}

export function listPlatformApiKeys() {
  return apiFetch<ApiPlatformApiKeysResponse>(
    "/platform/developer/api-keys",
    { method: "GET" },
    "Unable to load tenant API keys.",
  );
}

export function revokePlatformApiKey(id: string) {
  return apiFetch<ApiPlatformApiKey>(
    `/platform/developer/api-keys/${encodeURIComponent(id)}/revoke`,
    { method: "POST" },
    "Unable to revoke API key.",
  );
}

export function listPlatformWebhooks() {
  return apiFetch<ApiPlatformWebhooksResponse>(
    "/platform/developer/webhooks",
    { method: "GET" },
    "Unable to load tenant webhooks.",
  );
}

export function listPlatformWebhookDeliveries(limit = 100) {
  return apiFetch<ApiPlatformWebhookDeliveriesResponse>(
    `/platform/developer/webhooks/deliveries?limit=${limit}`,
    { method: "GET" },
    "Unable to load webhook deliveries.",
  );
}

export function retryPlatformWebhookDelivery(id: string) {
  return apiFetch<ApiPlatformWebhookDelivery>(
    `/platform/developer/webhooks/deliveries/${encodeURIComponent(id)}/retry`,
    { method: "POST" },
    "Unable to retry webhook delivery.",
  );
}
