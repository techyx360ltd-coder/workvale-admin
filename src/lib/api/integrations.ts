import { apiFetch } from "./client";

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

export interface ApiPlatformProviderStatus {
  id: string;
  slug: string;
  name: string;
  provider: string;
  category: string;
  status: "Connected" | "Disconnected" | "Error" | "Coming soon";
  environment: "Live" | "Sandbox" | "N/A";
  description: string;
  detail: string;
  updatedAt: string;
}

export async function listPlatformProviderStatuses() {
  return apiFetch<{ checkedAt: string; items: ApiPlatformProviderStatus[] }>(
    "/platform/integrations/providers",
    { method: "GET" },
  );
}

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
