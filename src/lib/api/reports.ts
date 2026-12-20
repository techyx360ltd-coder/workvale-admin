import { apiFetch, extractErrorMessage, sessionFetch } from "./client";
import type { ApiErrorBody } from "./client";
import type { BusinessReport } from "@/lib/business-reports";
import type { FinancialReport } from "@/lib/financial-reports";
import type { PlatformReport } from "@/lib/platform-reports";

export type ApiPlatformReportType = "companies" | "financial" | "payments";

type ReportPeriod = "7d" | "30d" | "90d" | "12m";

export function getBusinessReport(period: ReportPeriod) {
  return apiFetch<BusinessReport>(
    `/platform/reports/business?period=${period}`,
    { method: "GET" },
    "Unable to load the business report.",
  );
}

export function getFinancialReport(period: ReportPeriod) {
  return apiFetch<FinancialReport>(
    `/platform/reports/financial?period=${period}`,
    { method: "GET" },
    "Unable to load the financial report.",
  );
}

export function getPlatformReport(period: ReportPeriod) {
  return apiFetch<PlatformReport>(
    `/platform/reports/platform?period=${period}`,
    { method: "GET" },
    "Unable to load the platform report.",
  );
}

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
