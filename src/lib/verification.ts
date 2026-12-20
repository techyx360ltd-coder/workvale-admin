import type { ApiOrganisation, ApiVerificationDocument } from "@/lib/api";

export type VerificationReviewStatus =
  | "Pending review"
  | "Verified"
  | "Rejected"
  | "Additional Information Required";

export type VerificationTab =
  | "all"
  | "pending"
  | "verified"
  | "rejected";

export type VerificationDocument = {
  id: string;
  name: string;
  category: "certificate" | "supporting";
  fileName: string;
  submittedOn: string;
  status: ApiVerificationDocument["status"];
  reviewNote: string | null;
};

export type VerificationSubmission = {
  id: string;
  name: string;
  email: string;
  phone: string;
  registrationNo: string;
  businessType: string;
  industry: string;
  address: string;
  city: string;
  country: string;
  status: VerificationReviewStatus;
  notes: string | null;
  submittedOn: string;
  submittedOnIso: string;
  documentsCount: number;
  documents: VerificationDocument[];
  initials: string;
  accent: string;
  logoUrl: string | null;
};

export const verificationTabs: { id: VerificationTab; label: string }[] = [
  { id: "all", label: "All Submissions" },
  { id: "pending", label: "Pending review" },
  { id: "verified", label: "Verified" },
  { id: "rejected", label: "Rejected" },
];

export const verificationStatusDescriptions: Record<
  VerificationReviewStatus,
  string
> = {
  "Pending review":
    "Verification has been submitted and is awaiting review.",
  Verified: "Company information and submitted documents have been approved.",
  Rejected: "Verification was declined.",
  "Additional Information Required":
    "Company needs to provide more information or documents.",
};

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function initialsFromName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CO";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

export function mapApiVerificationStatus(
  status: ApiOrganisation["verificationStatus"],
): VerificationReviewStatus | null {
  if (status === "pending") return "Pending review";
  if (status === "verified") return "Verified";
  if (status === "rejected") return "Rejected";
  if (status === "additional_info_required") {
    return "Additional Information Required";
  }
  return null;
}

export function toApiVerificationStatus(
  status: VerificationReviewStatus,
): ApiOrganisation["verificationStatus"] {
  if (status === "Verified") return "verified";
  if (status === "Rejected") return "rejected";
  if (status === "Additional Information Required") {
    return "additional_info_required";
  }
  return "pending";
}

export function mapVerificationDocument(
  document: ApiVerificationDocument,
): VerificationDocument {
  return {
    id: document.id,
    name: document.documentLabel,
    category:
      document.documentType === "certificate_of_incorporation"
        ? "certificate"
        : "supporting",
    fileName: document.fileName,
    submittedOn: formatDate(document.createdAt),
    status: document.status,
    reviewNote: document.reviewNote,
  };
}

/** `documents` are loaded separately; pass a count for directory listings. */
export function mapOrganisationToVerification(
  organisation: ApiOrganisation,
  documents: ApiVerificationDocument[] = [],
  documentsCount = documents.length,
): VerificationSubmission | null {
  const status = mapApiVerificationStatus(organisation.verificationStatus);
  if (!status) return null;

  const addressParts = [
    organisation.address,
    organisation.city,
    organisation.state,
    organisation.country,
  ].filter(Boolean);

  return {
    id: organisation.id,
    name: organisation.name,
    email: organisation.email ?? "",
    phone: organisation.phone ?? "",
    registrationNo: organisation.registrationNumber ?? "—",
    businessType: organisation.businessType ?? "—",
    industry:
      organisation.businessCategory?.name ?? organisation.industry ?? "—",
    address: addressParts.join(", ") || "—",
    city: organisation.city ?? "",
    country: organisation.country ?? "",
    status,
    notes: organisation.verificationNotes ?? null,
    submittedOn: formatDate(organisation.createdAt),
    submittedOnIso: organisation.createdAt.slice(0, 10),
    documentsCount,
    documents: documents.map(mapVerificationDocument),
    initials: initialsFromName(organisation.name),
    accent:
      organisation.secondaryColour ||
      organisation.primaryColour ||
      "#08bb1e",
    logoUrl: organisation.logoUrl,
  };
}
