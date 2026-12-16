"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { CustomSelect } from "@/components/ui/custom-select";
import { TablePagination } from "@/components/ui/table-pagination";
import { businessTypeOptions, industryOptions } from "@/lib/add-company-options";
import { listOrganisations } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  mapOrganisationToVerification,
  verificationTabs,
  type VerificationReviewStatus,
  type VerificationSubmission,
  type VerificationTab,
} from "@/lib/verification";

function StatusPill({ status }: { status: VerificationReviewStatus }) {
  const styles: Record<VerificationReviewStatus, string> = {
    "Pending review": "bg-[#fff4e5] text-warning",
    Verified: "bg-[#e8f9ea] text-primary",
    Rejected: "bg-[#fdecee] text-danger",
    "Additional Information Required": "bg-[#eef2ff] text-[#3b5bdb]",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

export function CompanyVerificationPage() {
  const router = useRouter();
  const [submissions, setSubmissions] = useState<VerificationSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<VerificationTab>("all");
  const [statusFilter, setStatusFilter] = useState<
    VerificationReviewStatus | "all"
  >("all");
  const [businessType, setBusinessType] = useState("all");
  const [industry, setIndustry] = useState("all");
  const [submittedOn, setSubmittedOn] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const loadSubmissions = useCallback(async () => {
    setLoading(true);
    try {
      const organisations = await listOrganisations();
      setSubmissions(
        organisations
          .map(mapOrganisationToVerification)
          .filter((item): item is VerificationSubmission => item !== null),
      );
    } catch (error) {
      toast.error(
        "Could not load verifications",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSubmissions();
  }, [loadSubmissions]);

  const stats = useMemo(() => {
    const pending = submissions.filter(
      (item) =>
        item.status === "Pending review" ||
        item.status === "Additional Information Required",
    ).length;
    const verified = submissions.filter(
      (item) => item.status === "Verified",
    ).length;
    const rejected = submissions.filter(
      (item) => item.status === "Rejected",
    ).length;

    return {
      total: submissions.length,
      pending,
      verified,
      rejected,
    };
  }, [submissions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    return submissions.filter((item) => {
      if (tab === "pending") {
        if (
          item.status !== "Pending review" &&
          item.status !== "Additional Information Required"
        ) {
          return false;
        }
      }
      if (tab === "verified" && item.status !== "Verified") return false;
      if (tab === "rejected" && item.status !== "Rejected") return false;

      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (businessType !== "all" && item.businessType !== businessType) {
        return false;
      }
      if (industry !== "all" && item.industry !== industry) return false;
      if (submittedOn && item.submittedOnIso !== submittedOn) return false;

      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.registrationNo.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q)
      );
    });
  }, [
    submissions,
    search,
    tab,
    statusFilter,
    businessType,
    industry,
    submittedOn,
  ]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    statusFilter !== "all" ||
    businessType !== "all" ||
    industry !== "all" ||
    Boolean(submittedOn) ||
    tab !== "all";

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [search, tab, statusFilter, businessType, industry, submittedOn, pageSize]);

  function clearFilters() {
    setSearch("");
    setTab("all");
    setStatusFilter("all");
    setBusinessType("all");
    setIndustry("all");
    setSubmittedOn("");
    setPage(1);
  }

  return (
    <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
          Company Verification
        </h1>
        <p className="mt-1.5 text-sm text-muted sm:text-base">
          Review and verify outsourcing companies registered on Workvale.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Submissions"
          value={stats.total}
          hint="Companies that submitted verification"
        />
        <StatCard
          label="Pending review"
          value={stats.pending}
          hint="Awaiting verification"
          hintTone="warning"
        />
        <StatCard
          label="Verified Companies"
          value={stats.verified}
          hint="Successfully completed verification"
          hintTone="success"
        />
        <StatCard
          label="Rejected Submissions"
          value={stats.rejected}
          hint="Declined after review"
          hintTone="danger"
        />
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold text-navy">
            Verification directory
          </h2>
          <p className="mt-1 text-sm text-muted">
            Search, filter, and review company verification submissions.
          </p>
        </div>

        <div className="space-y-4 border-b border-border px-5 py-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
            <label className="relative min-w-0 flex-1">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by company name, registration number or email address"
                className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
              />
            </label>

            <div className="flex min-w-0 flex-wrap items-center gap-2 xl:justify-end">
              {verificationTabs.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`rounded-full px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition ${
                    tab === item.id
                      ? "bg-navy text-white"
                      : "bg-surface text-muted hover:text-navy"
                  }`}
                >
                  {item.label}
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

          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <CustomSelect
              label="Verification Status"
              value={statusFilter}
              onChange={(value) =>
                setStatusFilter(value as VerificationReviewStatus | "all")
              }
              options={[
                { value: "all", label: "All statuses" },
                { value: "Pending review", label: "Pending review" },
                { value: "Verified", label: "Verified" },
                { value: "Rejected", label: "Rejected" },
                {
                  value: "Additional Information Required",
                  label: "Additional Information Required",
                },
              ]}
            />
            <CustomSelect
              label="Business Type"
              value={businessType}
              onChange={setBusinessType}
              options={[
                { value: "all", label: "All business types" },
                ...businessTypeOptions.map((option) => ({
                  value: option,
                  label: option,
                })),
              ]}
            />
            <CustomSelect
              label="Industry"
              value={industry}
              onChange={setIndustry}
              options={[
                { value: "all", label: "All industries" },
                ...industryOptions.map((option) => ({
                  value: option,
                  label: option,
                })),
              ]}
            />
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-muted">
                Submission Date
              </span>
              <input
                type="date"
                value={submittedOn}
                onChange={(event) => setSubmittedOn(event.target.value)}
                className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm text-navy outline-none focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
              />
            </label>
          </div>
        </div>

        {loading ? (
          <div className="px-6 py-16 text-center text-sm text-muted">
            Loading verification submissions…
          </div>
        ) : submissions.length === 0 ? (
          <EmptyState
            title="No verification submissions yet."
            description="Companies that submit verification details will appear here for review."
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No submissions match your filters."
            description="Try adjusting your search or clearing some filters."
            actionLabel="Clear filters"
            onAction={clearFilters}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
                  <tr>
                    <th className="px-5 py-3 font-medium">Company</th>
                    <th className="px-5 py-3 font-medium">
                      Registration Number
                    </th>
                    <th className="min-w-[11rem] px-5 py-3 font-medium">
                      Business Type
                    </th>
                    <th className="px-5 py-3 font-medium">Documents</th>
                    <th className="px-5 py-3 font-medium">Submitted On</th>
                    <th className="px-5 py-3 font-medium">
                      Verification Status
                    </th>
                    <th className="px-5 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((item) => (
                    <tr
                      key={item.id}
                      className="border-t border-border align-top"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-start gap-3">
                          <span
                            className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
                            style={{ backgroundColor: item.accent }}
                          >
                            {item.initials}
                          </span>
                          <span>
                            <span className="block font-semibold text-navy">
                              {item.name}
                            </span>
                            <span className="block text-xs text-muted">
                              {item.email || "No email"}
                            </span>
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-navy">
                        {item.registrationNo}
                      </td>
                      <td className="min-w-[11rem] px-5 py-4 whitespace-normal text-navy">
                        {item.businessType}
                      </td>
                      <td className="px-5 py-4 font-medium text-navy">
                        {item.documentsCount}
                      </td>
                      <td className="px-5 py-4 text-muted">{item.submittedOn}</td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <StatusPill status={item.status} />
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            router.push(`/company-verification/${item.id}`)
                          }
                          className="inline-flex whitespace-nowrap rounded-xl border border-border bg-white px-3 py-2 text-sm font-semibold text-navy hover:bg-surface"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <TablePagination
              page={currentPage}
              pageSize={pageSize}
              totalItems={filtered.length}
              itemLabel="submissions"
              onPageChange={setPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
            />
          </>
        )}
      </section>
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
  hintTone = "muted",
}: {
  label: string;
  value: number;
  hint: string;
  hintTone?: "muted" | "success" | "warning" | "danger";
}) {
  const hintClass = {
    muted: "text-muted",
    success: "text-primary",
    warning: "text-warning",
    danger: "text-danger",
  }[hintTone];

  return (
    <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight text-navy">
        {value.toLocaleString()}
      </p>
      <p className={`mt-2 text-xs font-medium ${hintClass}`}>{hint}</p>
    </article>
  );
}

function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="px-6 py-16 text-center">
      <h3 className="text-lg font-semibold text-navy">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted">{description}</p>
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}
