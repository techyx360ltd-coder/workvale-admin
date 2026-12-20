import { apiFetch } from "./client";

export interface ApiPlatformHealthCheck {
  name: string;
  status: "up" | "degraded" | "down";
  latencyMs?: number;
  detail: string;
}

export interface ApiPlatformHealth {
  status: "operational" | "degraded" | "down";
  label: string;
  servicesUp: number;
  servicesTotal: number;
  checkedAt: string;
  checks: ApiPlatformHealthCheck[];
}

export function getPlatformHealth() {
  return apiFetch<ApiPlatformHealth>("/platform/health", { method: "GET" });
}
