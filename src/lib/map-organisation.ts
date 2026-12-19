import type {
  ApiOrganisation,
  ApiOrganisationStatus,
  ApiOrganisationSubscriptionPlan,
  ApiOrganisationSubscriptionStatus,
  ApiOrganisationVerificationStatus,
  CreateOrganisationPayload,
} from "@/lib/api";
import type { AddCompanyFormState } from "@/lib/add-company-options";
import type {
  AccountStatus,
  CompanyRecord,
  SubscriptionPlan,
  SubscriptionStatus,
  VerificationStatus,
} from "@/lib/demo-companies";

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

function mapAccountStatus(status: ApiOrganisationStatus): AccountStatus {
  if (status === "active") return "Active";
  if (status === "suspended") return "Suspended";
  if (status === "draft") return "Draft";
  return "Inactive";
}

function mapVerification(
  status: ApiOrganisationVerificationStatus,
): VerificationStatus {
  if (status === "verified") return "Verified";
  if (status === "pending" || status === "additional_info_required") {
    return "Pending review";
  }
  if (status === "rejected") return "Rejected";
  return "Unverified";
}

function mapPlan(
  plan: ApiOrganisationSubscriptionPlan | null,
): SubscriptionPlan {
  const labels: Record<ApiOrganisationSubscriptionPlan, SubscriptionPlan> = {
    "free-trial": "Free Trial",
    starter: "Starter",
    growth: "Growth",
    professional: "Professional",
    enterprise: "Enterprise",
  };
  return plan ? labels[plan] : "Starter";
}

function mapSubscriptionStatus(
  status: ApiOrganisationSubscriptionStatus | null,
): SubscriptionStatus {
  if (status === "trial") return "Trial";
  if (status === "past_due" || status === "pending_payment") return "Past due";
  if (status === "cancelled") return "Cancelled";
  return "Active";
}

export function mapOrganisationToCompany(
  organisation: ApiOrganisation,
): CompanyRecord {
  return {
    id: organisation.id,
    name: organisation.name,
    email: organisation.email ?? "",
    registrationNo: organisation.registrationNumber ?? "—",
    employeesManaged: organisation.employeesManaged,
    subscriptionPlan: mapPlan(organisation.subscriptionPlan),
    subscriptionStatus: mapSubscriptionStatus(organisation.subscriptionStatus),
    verification: mapVerification(organisation.verificationStatus),
    accountStatus: mapAccountStatus(organisation.status),
    dateJoined: formatDate(organisation.createdAt),
    dateJoinedIso: organisation.createdAt.slice(0, 10),
    industry:
      organisation.businessCategory?.name ??
      organisation.industry ??
      "—",
    phone: organisation.phone ?? "",
    address: organisation.address ?? "",
    city: organisation.city ?? "",
    country: organisation.country ?? "",
    initials: initialsFromName(organisation.name),
    accent:
      organisation.secondaryColour ||
      organisation.primaryColour ||
      "#08bb1e",
  };
}

function mapFormAccountStatus(
  value: string,
): ApiOrganisationStatus | undefined {
  if (value === "Active") return "active";
  if (value === "Inactive") return "inactive";
  return undefined;
}

function mapFormVerification(
  value: string,
): ApiOrganisationVerificationStatus | undefined {
  if (value === "Verified") return "verified";
  if (value === "Rejected") return "rejected";
  if (
    value === "Pending review" ||
    value === "Pending Verification" ||
    value === "Pending Review"
  ) {
    return "pending";
  }
  if (value === "Unverified") return "unverified";
  return undefined;
}

function mapFormPlan(
  value: string,
): ApiOrganisationSubscriptionPlan | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const map: Record<string, ApiOrganisationSubscriptionPlan> = {
    "Free Trial": "free-trial",
    Starter: "starter",
    Growth: "growth",
    Professional: "professional",
    Enterprise: "enterprise",
  };
  return (
    map[trimmed] ??
    trimmed
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
  );
}

function mapFormSubscriptionStatus(
  value: string,
): ApiOrganisationSubscriptionStatus | undefined {
  const map: Record<string, ApiOrganisationSubscriptionStatus> = {
    Active: "active",
    Trial: "trial",
    "Pending Payment": "pending_payment",
  };
  return map[value];
}

export function mapAddCompanyFormToPayload(
  form: AddCompanyFormState,
): CreateOrganisationPayload {
  const allowance = Number.parseInt(form.employeeAllowance, 10);

  return {
    name: form.companyName.trim(),
    tradingName: form.tradingName.trim() || undefined,
    registrationNumber: form.registrationNumber.trim() || undefined,
    businessType: form.businessType || undefined,
    industry: form.industry || undefined,
    businessCategoryId: form.businessCategoryId || undefined,
    email: form.companyEmail.trim() || undefined,
    phone: form.companyPhone.trim() || undefined,
    website: form.website.trim() || undefined,
    country: form.country || undefined,
    state: form.state || undefined,
    city: form.city.trim() || undefined,
    address: form.businessAddress.trim() || undefined,
    status: mapFormAccountStatus(form.accountStatus),
    verificationStatus: mapFormVerification(form.verificationStatus),
    subscriptionPlan: mapFormPlan(form.subscriptionPlan),
    subscriptionStatus: mapFormSubscriptionStatus(
      form.initialSubscriptionStatus,
    ),
    billingCycle: form.billingCycle || undefined,
    subscriptionStartDate: form.subscriptionStartDate || undefined,
    trialPeriod: form.trialPeriod || undefined,
    employeeAllowance: Number.isFinite(allowance) && allowance > 0
      ? allowance
      : undefined,
    allowCompanyAccess: form.allowCompanyAccess !== "Disabled",
    logoUrl: form.logoUrl || undefined,
    primaryColour: form.primaryColour || undefined,
    secondaryColour: form.secondaryColour || undefined,
    workspaceName: form.workspaceName.trim() || undefined,
    sendInvite: form.sendInvite,
    adminEmail: form.adminEmail.trim() || undefined,
    adminFirstName: form.adminFirstName.trim() || undefined,
    adminLastName: form.adminLastName.trim() || undefined,
    adminPhone: form.adminPhone.trim() || undefined,
    adminJobTitle: form.adminJobTitle.trim() || undefined,
  };
}

export function mapAddCompanyFormToDraftPayload(
  form: AddCompanyFormState,
  wizardStep: number,
) {
  const payload = mapAddCompanyFormToPayload(form);
  return {
    ...payload,
    name: form.companyName.trim() || undefined,
    wizardStep,
  };
}

export function mapOrganisationToAddCompanyForm(
  organisation: ApiOrganisation,
): AddCompanyFormState {
  const draft = organisation.draftMeta;
  const planLabels: Record<string, string> = {
    "free-trial": "Free Trial",
    starter: "Starter",
    growth: "Growth",
    professional: "Professional",
    enterprise: "Enterprise",
  };
  const subscriptionLabels: Record<string, string> = {
    active: "Active",
    trial: "Trial",
    pending_payment: "Pending Payment",
  };
  const verificationLabels: Record<string, string> = {
    pending: "Pending review",
    verified: "Verified",
    rejected: "Rejected",
    unverified: "Unverified",
    additional_info_required: "Pending review",
  };

  return {
    companyName:
      organisation.name === "Untitled company" ? "" : organisation.name,
    tradingName: organisation.tradingName ?? "",
    registrationNumber: organisation.registrationNumber ?? "",
    businessType: organisation.businessType ?? "",
    industry:
      organisation.businessCategory?.name ?? organisation.industry ?? "",
    businessCategoryId: organisation.businessCategoryId ?? "",
    companyEmail: organisation.email ?? "",
    companyPhone: organisation.phone ?? "",
    website: organisation.website ?? "",
    country: organisation.country ?? "Nigeria",
    state: organisation.state ?? "",
    city: organisation.city ?? "",
    businessAddress: organisation.address ?? "",
    adminFirstName: draft?.adminFirstName ?? "",
    adminLastName: draft?.adminLastName ?? "",
    adminEmail: draft?.adminEmail ?? "",
    adminPhone: draft?.adminPhone ?? "",
    adminJobTitle: draft?.adminJobTitle ?? "",
    sendInvite: draft?.sendInvite ?? true,
    subscriptionPlan: organisation.subscriptionPlan
      ? planLabels[organisation.subscriptionPlan] ?? ""
      : "",
    billingCycle: organisation.billingCycle ?? "",
    subscriptionStartDate: organisation.subscriptionStartDate ?? "",
    trialPeriod: organisation.trialPeriod ?? "No trial",
    employeeAllowance:
      organisation.employeeAllowance != null
        ? String(organisation.employeeAllowance)
        : "",
    initialSubscriptionStatus: organisation.subscriptionStatus
      ? subscriptionLabels[organisation.subscriptionStatus] ?? "Active"
      : "Active",
    logoFileName: organisation.logoUrl ? "Current logo" : "",
    logoUrl: organisation.logoUrl ?? "",
    // Primary = accent (buttons/links); secondary = supporting brand.
    // Never swap these — company chrome uses fixed navy, not secondary.
    primaryColour: organisation.primaryColour ?? "#08BB1E",
    secondaryColour: organisation.secondaryColour ?? "#051C3D",
    workspaceName: organisation.workspaceName ?? "",
    verificationStatus:
      verificationLabels[organisation.verificationStatus] ??
      "Unverified",
    accountStatus:
      organisation.status === "inactive" ? "Inactive" : "Active",
    allowCompanyAccess: organisation.allowCompanyAccess
      ? "Enabled"
      : "Disabled",
  };
}

export function mapOrganisationToUpdatePayload(
  form: AddCompanyFormState,
): import("@/lib/api").UpdateOrganisationPayload {
  const created = mapAddCompanyFormToPayload(form);
  return {
    name: created.name,
    tradingName: created.tradingName ?? null,
    registrationNumber: created.registrationNumber ?? null,
    businessType: created.businessType ?? null,
    industry: created.industry ?? null,
    businessCategoryId: created.businessCategoryId ?? null,
    email: created.email ?? null,
    phone: created.phone ?? null,
    website: created.website ?? null,
    country: created.country ?? null,
    state: created.state ?? null,
    city: created.city ?? null,
    address: created.address ?? null,
    status: created.status,
    verificationStatus: created.verificationStatus,
    subscriptionPlan: created.subscriptionPlan ?? null,
    subscriptionStatus: created.subscriptionStatus ?? null,
    billingCycle: created.billingCycle ?? null,
    subscriptionStartDate: created.subscriptionStartDate ?? null,
    trialPeriod: created.trialPeriod ?? null,
    employeeAllowance: created.employeeAllowance ?? null,
    allowCompanyAccess: created.allowCompanyAccess,
    primaryColour: created.primaryColour ?? null,
    logoUrl: created.logoUrl ?? null,
    secondaryColour: created.secondaryColour ?? null,
    workspaceName: created.workspaceName ?? null,
  };
}

export function dashboardStatusFromOrganisation(
  organisation: ApiOrganisation,
): "Active" | "Pending" | "Suspended" {
  if (organisation.status === "suspended") return "Suspended";
  if (
    organisation.status === "pending" ||
    organisation.verificationStatus === "pending"
  ) {
    return "Pending";
  }
  if (organisation.status === "active") return "Active";
  return "Pending";
}
