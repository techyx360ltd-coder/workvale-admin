import { apiFetch, extractErrorMessage, sessionFetch } from "./client";
import type { ApiErrorBody } from "./client";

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
