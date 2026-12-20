import type {
  listInvites,
  listOrganisations,
  listOrganisationsPage,
  listPlatformActivity,
} from "@/lib/api";

/**
 * Query keys start with their domain, so `invalidateQueries({ queryKey:
 * queryKeys.organisations.all })` refreshes every cached organisations query.
 */
export const queryKeys = {
  organisations: {
    all: ["organisations"] as const,
    list: (params?: Parameters<typeof listOrganisations>[0]) =>
      ["organisations", "list", params ?? {}] as const,
    page: (params: Parameters<typeof listOrganisationsPage>[0]) =>
      ["organisations", "page", params] as const,
  },
  invites: {
    all: ["invites"] as const,
    list: (params?: Parameters<typeof listInvites>[0]) =>
      ["invites", "list", params ?? {}] as const,
  },
  activity: {
    all: ["activity"] as const,
    list: (params?: Parameters<typeof listPlatformActivity>[0]) =>
      ["activity", "list", params ?? {}] as const,
  },
  health: {
    all: ["health"] as const,
    platform: () => ["health", "platform"] as const,
  },
  search: {
    all: ["search"] as const,
    platform: (q: string) => ["search", "platform", q] as const,
  },
  reports: {
    all: ["reports"] as const,
    business: (period: string) => ["reports", "business", period] as const,
    financial: (period: string) => ["reports", "financial", period] as const,
    platform: (period: string) => ["reports", "platform", period] as const,
  },
  developer: {
    all: ["developer"] as const,
    apiKeys: () => ["developer", "api-keys"] as const,
    webhooks: () => ["developer", "webhooks"] as const,
    deliveries: (limit = 100) => ["developer", "deliveries", limit] as const,
  },
  ai: {
    all: ["ai"] as const,
    settings: () => ["ai", "settings"] as const,
  },
};
