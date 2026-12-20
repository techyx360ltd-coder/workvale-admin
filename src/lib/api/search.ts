import { apiFetch } from "./client";

export type PlatformSearchHit = {
  id: string;
  type: "company" | "employee" | "ticket" | "invoice" | "staff";
  title: string;
  subtitle: string;
  status?: string;
  href: string;
};

export type PlatformSearchResponse = {
  q: string;
  companies: PlatformSearchHit[];
  employees: PlatformSearchHit[];
  tickets: PlatformSearchHit[];
  invoices: PlatformSearchHit[];
  staff: PlatformSearchHit[];
};

export function platformSearch(q: string, limit = 6) {
  const query = new URLSearchParams({ q: q.trim(), limit: String(limit) });
  return apiFetch<PlatformSearchResponse>(
    `/platform/search?${query.toString()}`,
    { method: "GET" },
    "Unable to search.",
  );
}
