import {
  downloadPlatformAuditLogsCsv,
} from "@/lib/api/audit-logs";
import {
  downloadPlatformReport,
  type ApiPlatformReportType,
} from "@/lib/api/reports";

export type CannedExportFormat = "CSV" | "PDF";

type CannedExportSource =
  | { kind: "report"; report: ApiPlatformReportType; formats: CannedExportFormat[] }
  | { kind: "audit-logs"; formats: CannedExportFormat[] };

/**
 * Maps each canned report card to the real export it can produce. Cards with
 * no entry have no backing export yet; their buttons are disabled rather than
 * downloading unrelated data.
 */
const CANNED_EXPORT_SOURCES: Record<string, CannedExportSource> = {
  // Business reports
  "rpt-company-growth": { kind: "report", report: "companies", formats: ["CSV", "PDF"] },
  "rpt-verification-pipeline": { kind: "report", report: "companies", formats: ["CSV", "PDF"] },

  // Financial reports
  "rpt-collections": { kind: "report", report: "payments", formats: ["CSV", "PDF"] },
  "rpt-refunds": { kind: "report", report: "payments", formats: ["CSV", "PDF"] },
  "rpt-ar-aging": { kind: "report", report: "financial", formats: ["CSV", "PDF"] },
  "rpt-past-due": { kind: "report", report: "financial", formats: ["CSV", "PDF"] },

  // Platform reports
  "rpt-audit-export": { kind: "audit-logs", formats: ["CSV"] },
};

export function cannedExportFormats(reportId: string): CannedExportFormat[] {
  return CANNED_EXPORT_SOURCES[reportId]?.formats ?? [];
}

export function canExportCanned(reportId: string, format: CannedExportFormat) {
  return cannedExportFormats(reportId).includes(format);
}

/** Downloads the real export behind a canned report card. */
export async function runCannedExport(reportId: string, format: CannedExportFormat) {
  const source = CANNED_EXPORT_SOURCES[reportId];
  if (!source || !source.formats.includes(format)) {
    throw new Error("This report export is not available yet.");
  }
  if (source.kind === "audit-logs") {
    await downloadPlatformAuditLogsCsv();
    return;
  }
  await downloadPlatformReport(source.report, format.toLowerCase() as "csv" | "pdf");
}
