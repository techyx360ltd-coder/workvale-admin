"use client";

import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { ProfileTab } from "@/components/companies/company-detail-page";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { CustomSelect } from "@/components/ui/custom-select";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/modal";
import { Pill, type PillTone } from "@/components/ui/pill";
import { RowActionsMenu } from "@/components/ui/row-actions-menu";
import { StatCard } from "@/components/ui/stat-card";
import { TablePagination } from "@/components/ui/table-pagination";
import {
  activateOrganisation,
  deactivateOrganisation,
  deleteOrganisation,
  listOrganisationsPage,
  suspendOrganisation,
  type ApiOrganisation,
} from "@/lib/api";
import {
  companyQuickTabs,
  type AccountStatus,
  type CompanyQuickTab,
  type CompanyRecord,
  type SubscriptionPlan,
  type SubscriptionStatus,
  type VerificationStatus,
} from "@/lib/demo-companies";
import { mapOrganisationToCompany } from "@/lib/map-organisation";
import { queryKeys } from "@/lib/query-keys";
import { toast } from "@/lib/toast";
import { useQueryErrorToast } from "@/lib/use-query-error-toast";

type OrganisationsPage = Awaited<ReturnType<typeof listOrganisationsPage>>;

type ConfirmAction = "activate" | "suspend" | "deactivate" | "delete" | null;

function formatEmployees(count: number) {
  return count.toLocaleString();
}

const verificationTone: Record<VerificationStatus, PillTone> = {
  Verified: "success",
  "Pending review": "warning",
  Rejected: "danger",
  Unverified: "muted",
};

const accountStatusTone: Record<AccountStatus, PillTone> = {
  Active: "success",
  Inactive: "muted",
  Suspended: "danger",
  Draft: "accent",
};

export function CompaniesPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const [search, setSearch] = useState("");
  const [quickTab, setQuickTab] = useState<CompanyQuickTab>("all");
  const [accountStatus, setAccountStatus] = useState<AccountStatus | "all">("all");
  const [verification, setVerification] = useState<VerificationStatus | "all">("all");
  const [plan, setPlan] = useState<SubscriptionPlan | "all">("all");
  const [subscriptionStatus, setSubscriptionStatus] = useState<
    SubscriptionStatus | "all"
  >("all");
  const [dateJoined, setDateJoined] = useState("");
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [confirmTarget, setConfirmTarget] = useState<CompanyRecord | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const pageParams = {
    page,
    limit: pageSize,
    status:
      accountStatus === "Active" || quickTab === "active"
        ? ("active" as const)
        : accountStatus === "Suspended" || quickTab === "suspended"
          ? ("suspended" as const)
          : accountStatus === "Inactive"
            ? ("inactive" as const)
            : accountStatus === "Draft"
              ? ("draft" as const)
              : undefined,
    verificationStatus:
      verification === "Verified"
        ? ("verified" as const)
        : verification === "Pending review" || quickTab === "pending"
          ? ("pending" as const)
          : verification === "Rejected"
            ? ("rejected" as const)
            : undefined,
    search: search.trim() || undefined,
  };
  const companiesQuery = useQuery({
    queryKey: queryKeys.organisations.page(pageParams),
    queryFn: () => listOrganisationsPage(pageParams),
    placeholderData: keepPreviousData,
  });
  useQueryErrorToast(companiesQuery.error, "Could not load companies");
  const loading = companiesQuery.isPending;
  const serverTotal = companiesQuery.data?.meta.total ?? 0;
  const companies = useMemo(
    () => companiesQuery.data?.items.map(mapOrganisationToCompany) ?? [],
    [companiesQuery.data],
  );

  /** Shows the change at once, then re-fetches so totals and other views catch up. */
  function applyToCachedPage(
    update: (items: ApiOrganisation[]) => ApiOrganisation[],
  ) {
    queryClient.setQueryData<OrganisationsPage>(
      queryKeys.organisations.page(pageParams),
      (previous) => (previous ? { ...previous, items: update(previous.items) } : previous),
    );
    void queryClient.invalidateQueries({ queryKey: queryKeys.organisations.all });
  }

  function replaceOrganisation(updated: ApiOrganisation) {
    applyToCachedPage((items) =>
      items.map((item) => (item.id === updated.id ? updated : item)),
    );
  }

  const stats = useMemo(() => {
    const active = companies.filter((c) => c.accountStatus === "Active").length;
    const pendingVerification = companies.filter(
      (c) => c.verification === "Pending review",
    ).length;
    const suspended = companies.filter(
      (c) => c.accountStatus === "Suspended",
    ).length;
    return {
      total: companies.length,
      active,
      pendingVerification,
      suspended,
    };
  }, [companies]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return companies.filter((company) => {
      if (quickTab === "active" && company.accountStatus !== "Active") return false;
      if (quickTab === "pending" && company.verification !== "Pending review") {
        return false;
      }
      if (quickTab === "suspended" && company.accountStatus !== "Suspended") return false;
      if (quickTab === "inactive" && company.accountStatus !== "Inactive") return false;

      if (accountStatus !== "all" && company.accountStatus !== accountStatus) return false;
      if (verification !== "all" && company.verification !== verification) return false;
      if (plan !== "all" && company.subscriptionPlan !== plan) return false;
      if (
        subscriptionStatus !== "all" &&
        company.subscriptionStatus !== subscriptionStatus
      ) {
        return false;
      }
      if (dateJoined && company.dateJoinedIso !== dateJoined) return false;

      if (!q) return true;
      return (
        company.name.toLowerCase().includes(q) ||
        company.email.toLowerCase().includes(q) ||
        company.registrationNo.toLowerCase().includes(q)
      );
    });
  }, [
    companies,
    search,
    quickTab,
    accountStatus,
    verification,
    plan,
    subscriptionStatus,
    dateJoined,
  ]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    accountStatus !== "all" ||
    verification !== "all" ||
    plan !== "all" ||
    subscriptionStatus !== "all" ||
    Boolean(dateJoined) ||
    quickTab !== "all";

  const totalItems = hasActiveFilters ? filtered.length : serverTotal;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pagedCompanies = filtered;

  useEffect(() => {
    setPage(1);
  }, [
    search,
    quickTab,
    accountStatus,
    verification,
    plan,
    subscriptionStatus,
    dateJoined,
    pageSize,
  ]);

  function clearFilters() {
    setSearch("");
    setQuickTab("all");
    setAccountStatus("all");
    setVerification("all");
    setPlan("all");
    setSubscriptionStatus("all");
    setDateJoined("");
    setPage(1);
  }

  function openProfile(company: CompanyRecord, tab: ProfileTab = "overview") {
    const href =
      tab === "overview"
        ? `/companies/${company.id}`
        : `/companies/${company.id}?tab=${tab}`;
    router.push(href);
  }

  function requestConfirm(company: CompanyRecord, action: ConfirmAction) {
    setConfirmTarget(company);
    setConfirmAction(action);
  }

  async function applyConfirm() {
    if (!confirmTarget || !confirmAction) return;

    setConfirming(true);
    try {
      if (confirmAction === "delete") {
        await deleteOrganisation(confirmTarget.id);
        applyToCachedPage((items) =>
          items.filter((item) => item.id !== confirmTarget.id),
        );
      } else if (confirmAction === "activate") {
        replaceOrganisation(await activateOrganisation(confirmTarget.id));
      } else if (confirmAction === "suspend") {
        replaceOrganisation(await suspendOrganisation(confirmTarget.id));
      } else {
        replaceOrganisation(await deactivateOrganisation(confirmTarget.id));
      }

      const labels = {
        activate: "Company reactivated",
        suspend: "Company suspended",
        deactivate: "Company deactivated",
        delete: "Company deleted",
      } as const;

      toast.success(labels[confirmAction], confirmTarget.name);
      setConfirmAction(null);
      setConfirmTarget(null);
    } catch (error) {
      toast.error(
        "Action failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setConfirming(false);
    }
  }

  return (
    <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-3xl">
          <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
            Companies
          </h1>
          <p className="mt-1.5 text-sm text-muted sm:text-base">
            Manage all outsourcing and staffing companies registered on Workvale.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              if (filtered.length === 0) {
                toast.info("Nothing to export", "No companies match your filters.");
                return;
              }
              const headers = ["Name", "Industry", "Country", "Plan", "Status", "Verification", "Email"];
              const esc = (v: unknown) => {
                const s = String(v ?? "");
                return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
              };
              const csv = [
                headers.map(esc).join(","),
                ...filtered.map((c) =>
                  [c.name, c.industry, c.country, c.subscriptionPlan, c.accountStatus, c.verification, c.email]
                    .map(esc)
                    .join(","),
                ),
              ].join("\r\n");
              const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = "workvale-companies.csv";
              a.click();
              URL.revokeObjectURL(url);
              toast.success("Export downloaded", `Exported ${filtered.length} companies.`);
            }}
            className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
          >
            Export
          </button>
          <button
            type="button"
            onClick={() => router.push("/companies/new")}
            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            + Add Company
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Companies"
          value={stats.total}
          hint="All registered companies"
          tone="success"
        />
        <StatCard
          label="Active Companies"
          value={stats.active}
          hint="Currently operational"
        />
        <StatCard
          label="Pending review"
          value={stats.pendingVerification}
          hint="Awaiting review"
          tone="warning"
        />
        <StatCard
          label="Suspended Companies"
          value={stats.suspended}
          hint="Access restricted"
          tone="danger"
        />
      </div>

      {/* Directory */}
      <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold text-navy">All Companies</h2>
          <p className="mt-1 text-sm text-muted">
            View and manage all companies registered on the Workvale platform.
          </p>
        </div>

        <div className="space-y-4 border-b border-border px-5 py-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
            <label className="relative min-w-0 flex-1">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by company name, email, registration number..."
                className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
              />
            </label>

            <div className="flex min-w-0 flex-wrap items-center gap-2 xl:justify-end">
              {companyQuickTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setQuickTab(tab.id)}
                  className={`rounded-full px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition ${
                    quickTab === tab.id
                      ? "bg-navy text-white"
                      : "bg-surface text-muted hover:text-navy"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-sm font-semibold text-primary hover:underline"
                >
                  Clear filters
                </button>
              ) : null}
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
            <CustomSelect
              label="Company Status"
              value={accountStatus}
              onChange={(v) => setAccountStatus(v as AccountStatus | "all")}
              options={[
                { value: "all", label: "All statuses" },
                { value: "Active", label: "Active" },
                { value: "Inactive", label: "Inactive" },
                { value: "Suspended", label: "Suspended" },
                { value: "Draft", label: "Draft" },
              ]}
            />
            <CustomSelect
              label="Verification Status"
              value={verification}
              onChange={(v) => setVerification(v as VerificationStatus | "all")}
              options={[
                { value: "all", label: "All verification" },
                { value: "Verified", label: "Verified" },
                { value: "Pending review", label: "Pending review" },
                { value: "Unverified", label: "Unverified" },
                { value: "Rejected", label: "Rejected" },
              ]}
            />
            <CustomSelect
              label="Subscription Plan"
              value={plan}
              onChange={(v) => setPlan(v as SubscriptionPlan | "all")}
              options={[
                { value: "all", label: "All plans" },
                { value: "Free Trial", label: "Free Trial" },
                { value: "Starter", label: "Starter" },
                { value: "Growth", label: "Growth" },
                { value: "Professional", label: "Professional" },
                { value: "Enterprise", label: "Enterprise" },
              ]}
            />
            <CustomSelect
              label="Subscription Status"
              value={subscriptionStatus}
              onChange={(v) =>
                setSubscriptionStatus(v as SubscriptionStatus | "all")
              }
              options={[
                { value: "all", label: "All subscription statuses" },
                { value: "Active", label: "Active" },
                { value: "Trial", label: "Trial" },
                { value: "Past due", label: "Past due" },
                { value: "Cancelled", label: "Cancelled" },
              ]}
            />
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-muted">
                Registration Date
              </span>
              <input
                type="date"
                value={dateJoined}
                onChange={(e) => setDateJoined(e.target.value)}
                className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm text-navy outline-none focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
              />
            </label>
          </div>
        </div>

        {loading ? (
          <div className="px-6 py-16 text-center text-sm text-muted">
            Loading companies…
          </div>
        ) : companies.length === 0 ? (
          <EmptyState
            title="No companies found yet."
            description="Companies that register on Workvale will appear here. You can also add a company manually."
            actionLabel="Add Company"
            onAction={() => router.push("/companies/new")}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="We couldn't find any companies matching your search."
            description="Try adjusting your search or clearing some filters."
            actionLabel="Clear filters"
            onAction={clearFilters}
          />
        ) : (
          <>
          <DataTable
            caption="Companies"
            rows={pagedCompanies}
            rowKey={(company) => company.id}
            rowClassName="align-top"
            columns={[
              {
                id: "company",
                header: "Company",
                cell: (company) => (
                  <button
                    type="button"
                    onClick={() => openProfile(company)}
                    className="flex items-start gap-3 text-left"
                  >
                    <span
                      className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
                      style={{ backgroundColor: company.accent }}
                    >
                      {company.initials}
                    </span>
                    <span>
                      <span className="block font-semibold text-navy">
                        {company.name}
                      </span>
                      <span className="block text-xs text-muted">
                        {company.email}
                      </span>
                      <span className="mt-1 block text-xs text-muted">
                        {formatEmployees(company.employeesManaged)} employees
                      </span>
                    </span>
                  </button>
                ),
              },
              {
                id: "registration",
                header: "Registration No.",
                className: "text-navy",
                cell: (company) => company.registrationNo,
              },
              {
                id: "employees",
                header: "Employees",
                className: "font-medium text-navy",
                cell: (company) => formatEmployees(company.employeesManaged),
              },
              {
                id: "subscription",
                header: "Subscription",
                cell: (company) => (
                  <>
                    <p className="font-medium text-navy">
                      {company.subscriptionPlan} Plan
                    </p>
                    <p className="text-xs text-muted">{company.subscriptionStatus}</p>
                  </>
                ),
              },
              {
                id: "verification",
                header: "Verification",
                className: "whitespace-nowrap",
                cell: (company) => (
                  <Pill tone={verificationTone[company.verification]}>
                    {company.verification}
                  </Pill>
                ),
              },
              {
                id: "account-status",
                header: "Account Status",
                className: "whitespace-nowrap",
                cell: (company) => (
                  <Pill tone={accountStatusTone[company.accountStatus]}>
                    {company.accountStatus}
                  </Pill>
                ),
              },
              {
                id: "date-joined",
                header: "Date Joined",
                className: "whitespace-nowrap text-muted",
                cell: (company) => company.dateJoined,
              },
              {
                id: "actions",
                header: "Actions",
                className: "whitespace-nowrap",
                cell: (company) => (
                  <RowActionsMenu
                    aria-label={`Actions for ${company.name}`}
                    widthClassName="w-52"
                    items={[
                      {
                        label: "View Company",
                        onClick: () => openProfile(company),
                      },
                      {
                        label: "Edit Details",
                        onClick: () =>
                          router.push(
                            company.accountStatus === "Draft"
                              ? `/companies/new?draftId=${company.id}`
                              : `/companies/${company.id}/edit`,
                          ),
                      },
                      {
                        label: "Verify Company",
                        onClick: () =>
                          router.push(
                            `/company-verification/${company.id}`,
                          ),
                      },
                      {
                        label: "Manage Subscription",
                        onClick: () =>
                          openProfile(company, "subscription"),
                      },
                      {
                        label: "View Employees",
                        onClick: () => openProfile(company, "employees"),
                      },
                      ...(company.accountStatus !== "Active"
                        ? [
                            {
                              label: "Reactivate Company",
                              separatorBefore: true,
                              onClick: () =>
                                requestConfirm(company, "activate"),
                            },
                          ]
                        : []),
                      {
                        label: "Suspend Company",
                        tone: "warning",
                        separatorBefore: true,
                        onClick: () =>
                          requestConfirm(company, "suspend"),
                      },
                      {
                        label: "Deactivate Company",
                        tone: "warning",
                        onClick: () =>
                          requestConfirm(company, "deactivate"),
                      },
                      {
                        label: "Delete Company",
                        tone: "danger",
                        onClick: () =>
                          requestConfirm(company, "delete"),
                      },
                    ]}
                  />
                ),
              },
            ]}
          />
            <TablePagination
              page={currentPage}
              pageSize={pageSize}
              totalItems={totalItems}
              itemLabel="companies"
              onPageChange={setPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
            />
          </>
        )}
      </section>

      {confirmAction && confirmTarget ? (
        <ConfirmModal
          action={confirmAction}
          companyName={confirmTarget.name}
          busy={confirming}
          onCancel={() => {
            if (confirming) return;
            setConfirmAction(null);
            setConfirmTarget(null);
          }}
          onConfirm={() => {
            void applyConfirm();
          }}
        />
      ) : null}
    </div>
  );
}

function ConfirmModal({
  action,
  companyName,
  busy,
  onCancel,
  onConfirm,
}: {
  action: Exclude<ConfirmAction, null>;
  companyName: string;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const copy = {
    activate: {
      title: "Reactivate company?",
      body: `Restore platform access for ${companyName}.`,
      confirm: "Reactivate Company",
    },
    suspend: {
      title: "Suspend company?",
      body: `Temporarily restrict platform access for ${companyName}.`,
      confirm: "Suspend Company",
    },
    deactivate: {
      title: "Deactivate company?",
      body: `Disable the company account for ${companyName}.`,
      confirm: "Deactivate Company",
    },
    delete: {
      title: "Delete company?",
      body: `Initiate controlled account deletion for ${companyName}. This should be used carefully.`,
      confirm: "Delete Company",
    },
  }[action];

  return (
    <ConfirmDialog
      title={copy.title}
      description={copy.body}
      confirmLabel={copy.confirm}
      tone={action === "delete" ? "danger" : "primary"}
      busy={busy}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}
