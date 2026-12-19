"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  getOrganisation,
  getOrganisationEntitlements,
  listInvites,
  listOrganisationActivity,
  listOrganisationBillingHistory,
  resendInvite,
  updateOrganisation,
  type ApiInvite,
  type ApiOrganisation,
  type ApiOrganisationActivityItem,
  type ApiOrganisationBillingHistoryItem,
  type ApiOrganisationEntitlement,
  type ApiOrganisationVerificationStatus,
} from "@/lib/api";
import type { CompanyRecord } from "@/lib/demo-companies";
import { mapOrganisationToCompany } from "@/lib/map-organisation";
import { toast } from "@/lib/toast";
import {
  mapApiVerificationStatus,
  verificationStatusDescriptions,
} from "@/lib/verification";

export type ProfileTab =
  | "overview"
  | "information"
  | "employees"
  | "subscription"
  | "verification"
  | "activity"
  | "settings";

const tabs: { id: ProfileTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "information", label: "Company Information" },
  { id: "employees", label: "Employees" },
  { id: "subscription", label: "Subscription & Billing" },
  { id: "verification", label: "Verification" },
  { id: "activity", label: "Activity Logs" },
  { id: "settings", label: "Settings" },
];

type CompanyDetailPageProps = {
  companyId: string;
  initialTab?: ProfileTab;
};

function StatusPill({
  label,
  tone,
}: {
  label: string;
  tone: "success" | "warning" | "danger" | "muted" | "primary";
}) {
  const styles = {
    success: "bg-[#e8f9ea] text-primary",
    warning: "bg-[#fff4e5] text-warning",
    danger: "bg-[#fdecee] text-danger",
    muted: "bg-surface text-muted",
    primary: "bg-[#e8f9ea] text-primary",
  }[tone];

  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${styles}`}>
      {label}
    </span>
  );
}

function verificationTone(status: CompanyRecord["verification"]) {
  if (status === "Verified") return "success" as const;
  if (status === "Pending review") return "warning" as const;
  if (status === "Rejected") return "danger" as const;
  return "muted" as const;
}

function accountTone(status: CompanyRecord["accountStatus"]) {
  if (status === "Active") return "success" as const;
  if (status === "Suspended") return "danger" as const;
  if (status === "Draft") return "primary" as const;
  return "muted" as const;
}

function isProfileTab(value: string | undefined): value is ProfileTab {
  return tabs.some((tab) => tab.id === value);
}

function formatLimitUsage(used: number, allowance: number) {
  if (!allowance || allowance <= 0) return `${used.toLocaleString()} / ∞`;
  return `${used.toLocaleString()} / ${allowance.toLocaleString()}`;
}

export function CompanyDetailPage({
  companyId,
  initialTab = "overview",
}: CompanyDetailPageProps) {
  const router = useRouter();
  const [company, setCompany] = useState<CompanyRecord | null>(null);
  const [organisation, setOrganisation] = useState<ApiOrganisation | null>(
    null,
  );
  const [entitlement, setEntitlement] =
    useState<ApiOrganisationEntitlement | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [invites, setInvites] = useState<ApiInvite[]>([]);
  const [invitesLoading, setInvitesLoading] = useState(false);
  const [resendingId, setResendingId] = useState<string | null>(null);
  const [verificationNotes, setVerificationNotes] = useState("");
  const [savingVerification, setSavingVerification] = useState(false);
  const [activeTab, setActiveTab] = useState<ProfileTab>(
    isProfileTab(initialTab) ? initialTab : "overview",
  );
  const [activityItems, setActivityItems] = useState<
    ApiOrganisationActivityItem[]
  >([]);
  const [billingItems, setBillingItems] = useState<
    ApiOrganisationBillingHistoryItem[]
  >([]);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      listOrganisationActivity(companyId).catch(() => ({ items: [] })),
      listOrganisationBillingHistory(companyId).catch(() => ({ items: [] })),
    ]).then(([actRes, billRes]) => {
      if (cancelled) return;
      setActivityItems(actRes.items ?? []);
      setBillingItems(billRes.items ?? []);
    });
    return () => {
      cancelled = true;
    };
  }, [companyId]);

  const applyOrganisation = useCallback((data: ApiOrganisation) => {
    setOrganisation(data);
    setCompany(mapOrganisationToCompany(data));
    setVerificationNotes(data.verificationNotes ?? "");
  }, []);

  const loadCompany = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const [data, entitlementData] = await Promise.all([
        getOrganisation(companyId),
        getOrganisationEntitlements(companyId).catch(() => null),
      ]);
      applyOrganisation(data);
      setEntitlement(entitlementData);
    } catch {
      setCompany(null);
      setEntitlement(null);
      setOrganisation(null);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [applyOrganisation, companyId]);

  const loadInvites = useCallback(async () => {
    setInvitesLoading(true);
    try {
      const data = await listInvites({ organisationId: companyId });
      setInvites(data.items);
    } catch {
      setInvites([]);
    } finally {
      setInvitesLoading(false);
    }
  }, [companyId]);

  useEffect(() => {
    void loadCompany();
  }, [loadCompany]);

  useEffect(() => {
    if (activeTab !== "settings" || !company) return;
    void loadInvites();
  }, [activeTab, company, loadInvites]);

  async function handleVerificationDecision(
    nextStatus: ApiOrganisationVerificationStatus,
  ) {
    if (
      (nextStatus === "rejected" || nextStatus === "additional_info_required") &&
      !verificationNotes.trim()
    ) {
      toast.error(
        "Remarks required",
        "Add a short note explaining what the company should correct.",
      );
      return;
    }

    setSavingVerification(true);
    try {
      const updated = await updateOrganisation(companyId, {
        verificationStatus: nextStatus,
        verificationNotes:
          nextStatus === "verified" ? null : verificationNotes.trim() || null,
      });
      applyOrganisation(updated);

      if (nextStatus === "verified") {
        toast.success(
          "Company verified",
          "The company has been approved on Workvale.",
        );
      } else if (nextStatus === "rejected") {
        toast.success(
          "Verification rejected",
          "The company will be notified of the reason.",
        );
      } else {
        toast.success(
          "More information requested",
          "The company has been asked to provide additional details.",
        );
      }
    } catch (error) {
      toast.error(
        "Update failed",
        error instanceof Error ? error.message : "Unable to update verification.",
      );
    } finally {
      setSavingVerification(false);
    }
  }

  async function handleResendInvite(invite: ApiInvite) {
    setResendingId(invite.id);
    try {
      const result = await resendInvite(invite.id);
      toast.success(
        "Invite resent",
        result.inviteUrl
          ? `New invite link ready for ${invite.email}.`
          : `Invitation emailed to ${invite.email}.`,
      );
      if (result.inviteUrl && typeof window !== "undefined") {
        try {
          await navigator.clipboard.writeText(result.inviteUrl);
          toast.info("Invite link copied", "Paste it for local testing.");
        } catch {
          // Clipboard may be blocked; invite still resent.
        }
      }
      await loadInvites();
    } catch (error) {
      toast.error(
        "Resend failed",
        error instanceof Error ? error.message : "Unable to resend invite.",
      );
    } finally {
      setResendingId(null);
    }
  }

  if (loading) {
    return (
      <div className="px-6 pt-8 pb-8 lg:px-8">
        <div className="rounded-2xl border border-border bg-white p-8 text-center text-sm text-muted shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          Loading company…
        </div>
      </div>
    );
  }

  if (!company || loadError) {
    return (
      <div className="px-6 pt-8 pb-8 lg:px-8">
        <div className="rounded-2xl border border-border bg-white p-8 text-center shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          <h1 className="text-xl font-bold text-navy">Company not found</h1>
          <p className="mt-2 text-sm text-muted">
            This company record is unavailable or has been removed.
          </p>
          <Link
            href="/companies"
            className="mt-5 inline-flex rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            Back to Companies
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
      <Link
        href="/companies"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition hover:text-primary"
      >
        <span aria-hidden>←</span>
        Back to Companies
      </Link>

      <header className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)] sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <div
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-lg font-bold text-white"
              style={{ backgroundColor: company.accent }}
            >
              {company.initials}
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-semibold tracking-tight text-navy sm:text-[1.75rem]">
                {company.name}
              </h1>
              <p className="mt-1 truncate text-sm text-muted">{company.email}</p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2 lg:justify-end">
            <button
              type="button"
              onClick={() =>
                router.push(
                  company.accountStatus === "Draft"
                    ? `/companies/new?draftId=${company.id}`
                    : `/companies/${company.id}/edit`,
                )
              }
              className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              Edit Details
            </button>
            <button
              type="button"
              onClick={() =>
                router.push(`/company-verification/${company.id}`)
              }
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
            >
              {company.verification === "Verified"
                ? "View Verification"
                : "Verify Company"}
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-3 border-t border-border pt-5 sm:grid-cols-3">
          <MetaItem label="Verification">
            <StatusPill
              label={company.verification}
              tone={verificationTone(company.verification)}
            />
          </MetaItem>
          <MetaItem label="Account status">
            <StatusPill
              label={company.accountStatus}
              tone={accountTone(company.accountStatus)}
            />
          </MetaItem>
          <MetaItem label="Subscription">
            <StatusPill
              label={`${company.subscriptionPlan} Plan`}
              tone="muted"
            />
          </MetaItem>
        </div>
      </header>

      {organisation?.verificationStatus === "pending" ||
      organisation?.verificationStatus === "additional_info_required" ? (
        <p className="rounded-2xl border border-[#ffe4b8] bg-[#fff8ec] px-4 py-3 text-sm text-[#9a6700]">
          {organisation.verificationStatus === "additional_info_required"
            ? "Additional information was requested. Waiting for the company to resubmit."
            : "This company has submitted its registration details and is awaiting verification."}
        </p>
      ) : null}
      {organisation?.verificationStatus === "unverified" ? (
        <p className="rounded-2xl border border-border bg-surface px-4 py-3 text-sm text-muted">
          This company has not submitted verification documents yet.
        </p>
      ) : null}
      {company.accountStatus === "Suspended" ? (
        <p className="rounded-2xl border border-[#ffd0cc] bg-[#fff1f0] px-4 py-3 text-sm text-danger">
          This company&apos;s access to Workvale has been temporarily restricted.
        </p>
      ) : null}

      <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <div className="overflow-x-auto border-b border-border px-3">
          <div className="flex min-w-max gap-1 py-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                  activeTab === tab.id
                    ? "bg-[#e8f9ea] text-primary"
                    : "text-muted hover:bg-surface hover:text-navy"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 sm:p-6">
          {activeTab === "overview" ? (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard
                  label="Employees managed"
                  value={company.employeesManaged.toLocaleString()}
                />
                <MetricCard
                  label="Subscription"
                  value={`${company.subscriptionPlan} Plan`}
                  hint={company.subscriptionStatus}
                />
                <MetricCard label="Industry" value={company.industry} />
                <MetricCard label="Date joined" value={company.dateJoined} />
              </div>
              <article className="rounded-2xl border border-border p-5">
                <h3 className="text-base font-semibold text-navy">
                  Account information
                </h3>
                <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                  <InfoRow label="Registration No." value={company.registrationNo} />
                  <InfoRow label="Business email" value={company.email} />
                  <InfoRow label="Phone" value={company.phone} />
                  <InfoRow
                    label="Location"
                    value={`${company.city}, ${company.country}`}
                  />
                </dl>
              </article>
            </div>
          ) : null}

          {activeTab === "information" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <InfoRow label="Registered name" value={company.name} />
              <InfoRow label="Business email" value={company.email} />
              <InfoRow label="Phone" value={company.phone} />
              <InfoRow label="Registration No." value={company.registrationNo} />
              <InfoRow label="Industry" value={company.industry} />
              <InfoRow
                label="Address"
                value={`${company.address}, ${company.city}, ${company.country}`}
              />
            </div>
          ) : null}

          {activeTab === "employees" ? (
            <div className="rounded-2xl border border-border bg-surface p-6">
              <p className="text-sm text-muted">
                Workforce managed by this company (not Workvale subscription seats).
              </p>
              <p className="mt-3 text-4xl font-bold text-navy">
                {company.employeesManaged.toLocaleString()}
              </p>
              <p className="mt-1 text-sm text-muted">
                Internal and outsourced employees in this workspace.
              </p>
              <button
                type="button"
                onClick={() => router.push("/employees")}
                className="mt-5 rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
              >
                View employees
              </button>
            </div>
          ) : null}

          {activeTab === "subscription" ? (
            <div className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <InfoRow
                  label="Current plan"
                  value={`${company.subscriptionPlan} Plan`}
                />
                <InfoRow
                  label="Billing status"
                  value={company.subscriptionStatus}
                />
                <InfoRow
                  label="Seats used"
                  value={
                    entitlement?.usage && entitlement.limits
                      ? formatLimitUsage(
                          entitlement.usage.seatsUsed,
                          entitlement.limits.employeeAllowance,
                        )
                      : "—"
                  }
                />
                <InfoRow
                  label="API keys / webhooks"
                  value={
                    entitlement?.usage && entitlement.limits
                      ? `${formatLimitUsage(entitlement.usage.apiKeysUsed, entitlement.limits.maxApiKeys)} · ${formatLimitUsage(entitlement.usage.webhooksUsed, entitlement.limits.maxWebhooks)}`
                      : "—"
                  }
                />
                <InfoRow
                  label="Modules locked"
                  value={entitlement?.gatedModulesLocked ? "Yes" : "No"}
                />
                <InfoRow
                  label="Company overrides"
                  value={
                    entitlement?.companyDisabledModules?.length
                      ? `${entitlement.companyDisabledModules.length} turned off`
                      : "None"
                  }
                />
              </div>

              <article className="rounded-2xl border border-border p-5">
                <h3 className="text-base font-semibold text-navy">
                  Plan modules &amp; company pack
                </h3>
                <p className="mt-1 text-sm text-muted">
                  Plan includes modules below. Company can only turn a subset
                  off — never enable beyond the plan.
                </p>
                <ul className="mt-4 space-y-2">
                  {(entitlement?.catalog ?? [])
                    .filter((module) => module.planGated)
                    .map((module) => {
                      const onPlan = entitlement?.planModules.includes(
                        module.id,
                      );
                      const disabledByCompany =
                        entitlement?.companyDisabledModules.includes(
                          module.id,
                        );
                      let state = "Not on plan";
                      if (onPlan && module.enabled) state = "Enabled";
                      else if (onPlan && disabledByCompany)
                        state = "Disabled by company";
                      else if (onPlan) state = "On plan";
                      return (
                        <li
                          key={module.id}
                          className="flex items-start justify-between gap-3 rounded-xl border border-border px-3 py-2.5"
                        >
                          <span>
                            <span className="block text-sm font-semibold text-navy">
                              {module.label}
                            </span>
                            <span className="block text-xs text-muted">
                              {module.description}
                            </span>
                          </span>
                          <span className="shrink-0 rounded-full bg-surface px-2.5 py-1 text-[11px] font-semibold text-muted">
                            {state}
                          </span>
                        </li>
                      );
                    })}
                </ul>
              </article>

              <article className="rounded-2xl border border-border p-5">
                <h3 className="text-base font-semibold text-navy">
                  Billing history
                </h3>
                {billingItems.length === 0 ? (
                  <p className="mt-2 text-sm text-muted">
                    No platform invoices recorded for this company yet.
                  </p>
                ) : (
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="text-xs text-muted uppercase">
                        <tr className="border-b border-border">
                          <th className="py-2 pr-4 font-medium">Invoice</th>
                          <th className="py-2 pr-4 font-medium">Status</th>
                          <th className="py-2 pr-4 font-medium">Issued</th>
                          <th className="py-2 text-right font-medium">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {billingItems.map((inv) => (
                          <tr key={inv.id}>
                            <td className="py-2.5 pr-4 font-medium text-navy">
                              {inv.invoiceNumber ?? inv.id.slice(0, 8)}
                            </td>
                            <td className="py-2.5 pr-4 capitalize text-muted">
                              {inv.status.replaceAll("_", " ")}
                            </td>
                            <td className="py-2.5 pr-4 text-muted">
                              {inv.issuedAt
                                ? new Date(inv.issuedAt).toLocaleDateString(
                                    "en-GB",
                                  )
                                : "—"}
                            </td>
                            <td className="py-2.5 text-right font-semibold text-navy">
                              {inv.currency}{" "}
                              {Number(inv.amount ?? 0).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </article>
            </div>
          ) : null}

          {activeTab === "verification" ? (
            <VerificationPanel
              company={company}
              organisation={organisation}
              notes={verificationNotes}
              saving={savingVerification}
              onNotesChange={setVerificationNotes}
              onOpenFullReview={() =>
                router.push(`/company-verification/${company.id}`)
              }
              onDecision={(status) => void handleVerificationDecision(status)}
            />
          ) : null}

          {activeTab === "activity" ? (
            activityItems.length === 0 ? (
              <p className="rounded-xl border border-border px-5 py-8 text-center text-sm text-muted">
                No activity recorded for this company yet.
              </p>
            ) : (
              <ul className="space-y-3">
                {activityItems.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-xl border border-border px-5 py-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-navy">
                        {item.action}
                      </p>
                      <span className="text-xs text-muted">
                        {new Date(item.createdAt).toLocaleString("en-GB")}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted">
                      {item.actorName || item.actorEmail || "System"}
                      {item.entityType ? ` · ${item.entityType}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )
          ) : null}

          {activeTab === "settings" ? (
            <div className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <InfoRow label="Account status" value={company.accountStatus} />
                <InfoRow
                  label="Workspace access"
                  value={
                    company.accountStatus === "Active"
                      ? "Enabled"
                      : "Restricted"
                  }
                />
              </div>

              <section className="rounded-2xl border border-border">
                <div className="border-b border-border px-5 py-4">
                  <h3 className="text-base font-semibold text-navy">
                    Admin invitations
                  </h3>
                  <p className="mt-1 text-sm text-muted">
                    Resend the company owner invite when it is still pending or
                    has expired.
                  </p>
                </div>

                <div className="p-5">
                  {invitesLoading ? (
                    <p className="text-sm text-muted">Loading invites…</p>
                  ) : invites.length === 0 ? (
                    <p className="text-sm text-muted">
                      No invitations found for this company.
                    </p>
                  ) : (
                    <ul className="space-y-3">
                      {invites.map((invite) => {
                        const canResend =
                          invite.status === "pending" ||
                          invite.status === "expired";
                        return (
                          <li
                            key={invite.id}
                            className="flex flex-col gap-3 rounded-xl border border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-navy">
                                {invite.email}
                              </p>
                              <p className="mt-1 text-xs text-muted">
                                {formatInviteRole(invite.role)} ·{" "}
                                {formatInviteStatus(invite.status)}
                                {invite.status !== "accepted"
                                  ? ` · Expires ${formatInviteDate(invite.expiresAt)}`
                                  : invite.acceptedAt
                                    ? ` · Accepted ${formatInviteDate(invite.acceptedAt)}`
                                    : null}
                              </p>
                            </div>
                            {canResend ? (
                              <button
                                type="button"
                                disabled={resendingId === invite.id}
                                onClick={() => void handleResendInvite(invite)}
                                className="shrink-0 rounded-xl border border-border bg-white px-3.5 py-2 text-sm font-semibold text-navy transition hover:bg-surface disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                {resendingId === invite.id
                                  ? "Resending…"
                                  : "Resend invite"}
                              </button>
                            ) : (
                              <StatusPill
                                label={
                                  invite.status === "accepted"
                                    ? "Already accepted"
                                    : "Not available"
                                }
                                tone={
                                  invite.status === "accepted"
                                    ? "success"
                                    : "muted"
                                }
                              />
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </section>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}

function MetaItem({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-medium tracking-wide text-muted uppercase">
        {label}
      </span>
      <div>{children}</div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-4">
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className="mt-1 text-2xl font-bold text-navy">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </article>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-xl border border-border px-4 py-3 text-sm">
      <span className="text-muted">{label}</span>
      <span className="text-right font-medium text-navy">{value}</span>
    </div>
  );
}

function formatInviteRole(role: string) {
  return role
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatInviteStatus(status: ApiInvite["status"]) {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function formatInviteDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function VerificationPanel({
  company,
  organisation,
  notes,
  saving,
  onNotesChange,
  onOpenFullReview,
  onDecision,
}: {
  company: CompanyRecord;
  organisation: ApiOrganisation | null;
  notes: string;
  saving: boolean;
  onNotesChange: (value: string) => void;
  onOpenFullReview: () => void;
  onDecision: (status: ApiOrganisationVerificationStatus) => void;
}) {
  const reviewStatus =
    organisation != null
      ? mapApiVerificationStatus(organisation.verificationStatus)
      : null;
  const canDecide =
    organisation?.verificationStatus === "pending" ||
    organisation?.verificationStatus === "additional_info_required" ||
    organisation?.verificationStatus === "unverified";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border px-5 py-4">
        <div>
          <p className="text-sm font-semibold text-navy">Verification status</p>
          <p className="mt-1 text-xs text-muted">
            {reviewStatus
              ? verificationStatusDescriptions[reviewStatus]
              : "No verification submission yet."}
          </p>
        </div>
        <StatusPill
          label={company.verification}
          tone={verificationTone(company.verification)}
        />
      </div>

      {organisation?.verificationNotes ? (
        <div className="rounded-xl border border-border bg-surface px-4 py-3 text-sm text-muted">
          <p className="text-xs font-semibold tracking-wide text-navy uppercase">
            Review notes
          </p>
          <p className="mt-1">{organisation.verificationNotes}</p>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onOpenFullReview}
          className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
        >
          Open full verification review
        </button>
      </div>

      {canDecide ? (
        <div className="space-y-3 rounded-2xl border border-border p-5">
          <div>
            <label
              htmlFor="verification-notes"
              className="text-sm font-semibold text-navy"
            >
              Review remarks
            </label>
            <p className="mt-1 text-xs text-muted">
              Required when rejecting or requesting more information.
            </p>
            <textarea
              id="verification-notes"
              value={notes}
              onChange={(event) => onNotesChange(event.target.value)}
              rows={3}
              placeholder="Add review comments for the company…"
              className="mt-2 w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => onDecision("verified")}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
            >
              {saving ? "Saving…" : "Approve / Verify"}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => onDecision("additional_info_required")}
              className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
            >
              Request info
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => onDecision("rejected")}
              className="rounded-xl border border-[#ffd0cc] bg-[#fff1f0] px-4 py-2.5 text-sm font-semibold text-danger hover:bg-[#ffe4e1] disabled:opacity-60"
            >
              Reject
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
