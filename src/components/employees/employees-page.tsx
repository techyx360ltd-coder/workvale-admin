"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { CustomSelect } from "@/components/ui/custom-select";
import { TablePagination } from "@/components/ui/table-pagination";
import { countryOptions, nigeriaStateOptions } from "@/lib/add-company-options";
import {
  listOrganisations,
  listPlatformEmployees,
  type ApiOrganisation,
  type ApiPlatformEmployeeStats,
} from "@/lib/api";
import {
  employeeQuickTabs,
  employmentStatusOptions,
  employmentTypeOptions,
  fullName,
  mapApiPlatformEmployee,
  toApiEmployeeCategory,
  toApiEmployeeStatus,
  type EmployeeQuickTab,
  type EmployeeRecord,
  type EmploymentStatus,
  type EmploymentType,
} from "@/lib/demo-employees";
import { toast } from "@/lib/toast";

function StatusPill({ status }: { status: EmploymentStatus }) {
  const styles: Record<EmploymentStatus, string> = {
    Active: "bg-[#e8f9ea] text-primary",
    Inactive: "bg-surface text-muted",
    Terminated: "bg-[#fdecee] text-danger",
  };
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}>
      {status}
    </span>
  );
}

function TypePill({ type }: { type: EmploymentType }) {
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
        type === "Internal Employee"
          ? "bg-accent-soft text-navy"
          : "bg-[#eef2ff] text-[#2857FF]"
      }`}
    >
      {type === "Internal Employee" ? "Internal" : "Outsourced"}
    </span>
  );
}

const emptyStats: ApiPlatformEmployeeStats = {
  total: 0,
  active: 0,
  inactive: 0,
  terminated: 0,
  internal: 0,
  outsourced: 0,
};

export function EmployeesPage() {
  const router = useRouter();
  const [employees, setEmployees] = useState<EmployeeRecord[]>([]);
  const [stats, setStats] = useState<ApiPlatformEmployeeStats>(emptyStats);
  const [companies, setCompanies] = useState<ApiOrganisation[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [quickTab, setQuickTab] = useState<EmployeeQuickTab>("all");
  const [companyId, setCompanyId] = useState("all");
  const [employmentType, setEmploymentType] = useState<EmploymentType | "all">(
    "all",
  );
  const [employmentStatus, setEmploymentStatus] = useState<
    EmploymentStatus | "all"
  >("all");
  const [country, setCountry] = useState("all");
  const [state, setState] = useState("all");
  const [registrationDate, setRegistrationDate] = useState("");
  const [showFilters, setShowFilters] = useState(true);
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const loadEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const statusFromTab =
        quickTab === "active"
          ? "active"
          : quickTab === "inactive"
            ? "inactive"
            : quickTab === "terminated"
              ? "terminated"
              : undefined;
      const response = await listPlatformEmployees({
        organisationId: companyId !== "all" ? companyId : undefined,
        status:
          employmentStatus !== "all"
            ? toApiEmployeeStatus(employmentStatus)
            : statusFromTab,
        category:
          employmentType !== "all"
            ? toApiEmployeeCategory(employmentType)
            : undefined,
        search: debouncedSearch.trim() || undefined,
      });
      setEmployees(response.items.map(mapApiPlatformEmployee));
      setStats(response.stats);
    } catch (error) {
      toast.error(
        "Unable to load employees",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [companyId, debouncedSearch, employmentStatus, employmentType, quickTab]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    void loadEmployees();
  }, [loadEmployees]);

  useEffect(() => {
    let cancelled = false;
    async function loadCompanies() {
      try {
        const rows = await listOrganisations();
        if (!cancelled) setCompanies(rows);
      } catch {
        // Company filter falls back to empty list.
      }
    }
    void loadCompanies();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    function onDocClick(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpenId(null);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const filtered = useMemo(() => {
    return employees.filter((employee) => {
      if (country !== "all" && employee.country !== country) return false;
      if (state !== "all" && employee.state !== state) return false;
      if (registrationDate && employee.dateAddedIso !== registrationDate) {
        return false;
      }
      return true;
    });
  }, [employees, country, state, registrationDate]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    companyId !== "all" ||
    employmentType !== "all" ||
    employmentStatus !== "all" ||
    country !== "all" ||
    state !== "all" ||
    Boolean(registrationDate) ||
    quickTab !== "all";

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [
    search,
    quickTab,
    companyId,
    employmentType,
    employmentStatus,
    country,
    state,
    registrationDate,
    pageSize,
  ]);

  function clearFilters() {
    setSearch("");
    setQuickTab("all");
    setCompanyId("all");
    setEmploymentType("all");
    setEmploymentStatus("all");
    setCountry("all");
    setState("all");
    setRegistrationDate("");
    setPage(1);
  }

  function openProfile(employee: EmployeeRecord) {
    setMenuOpenId(null);
    router.push(`/employees/${employee.id}`);
  }

  function exportEmployees() {
    if (filtered.length === 0) {
      toast.info("Nothing to export", "No employees match the current filters.");
      return;
    }
    const header = [
      "Employee ID",
      "First name",
      "Last name",
      "Email",
      "Company",
      "Type",
      "Job title",
      "Client",
      "Status",
      "Date added",
    ];
    const rows = filtered.map((row) =>
      [
        row.employeeId,
        row.firstName,
        row.lastName,
        row.email,
        row.companyName,
        row.employmentType,
        row.jobTitle,
        row.clientCompany ?? "",
        row.employmentStatus,
        row.dateAdded,
      ]
        .map((cell) => `"${String(cell).replaceAll('"', '""')}"`)
        .join(","),
    );
    const blob = new Blob([[header.join(","), ...rows].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `workvale-employees-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success("Export ready", `${filtered.length} employees exported.`);
  }

  return (
    <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-3xl">
          <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
            Employees
          </h1>
          <p className="mt-1.5 text-sm text-muted sm:text-base">
            View and monitor employees registered across all companies on
            Workvale.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowFilters((value) => !value)}
            className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
          >
            {showFilters ? "Hide Filters" : "Filter Employees"}
          </button>
          <button
            type="button"
            onClick={exportEmployees}
            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            Export Employees
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Employees"
          value={stats.total}
          hint={loading ? "Loading…" : "Across all companies"}
          hintTone="success"
        />
        <StatCard
          label="Active Employees"
          value={stats.active}
          hint="Currently active records"
        />
        <StatCard
          label="Internal Employees"
          value={stats.internal}
          hint="Employed by registered companies"
        />
        <StatCard
          label="Outsourced Employees"
          value={stats.outsourced}
          hint="Managed across client companies"
        />
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold text-navy">All Employees</h2>
          <p className="mt-1 text-sm text-muted">
            Browse employee records across registered companies. View employment
            classifications, associated companies and account status.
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
                placeholder="Search by employee name, employee ID, email or company..."
                className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
              />
            </label>

            <div className="flex min-w-0 flex-wrap items-center gap-2 xl:justify-end">
              {employeeQuickTabs.map((tab) => (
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

          {showFilters ? (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
              <CustomSelect
                label="Company"
                value={companyId}
                onChange={setCompanyId}
                options={[
                  { value: "all", label: "All companies" },
                  ...companies.map((company) => ({
                    value: company.id,
                    label: company.name,
                  })),
                ]}
              />
              <CustomSelect
                label="Employment Type"
                value={employmentType}
                onChange={(value) =>
                  setEmploymentType(value as EmploymentType | "all")
                }
                options={[
                  { value: "all", label: "All types" },
                  ...employmentTypeOptions.map((option) => ({
                    value: option,
                    label: option,
                  })),
                ]}
              />
              <CustomSelect
                label="Employment Status"
                value={employmentStatus}
                onChange={(value) =>
                  setEmploymentStatus(value as EmploymentStatus | "all")
                }
                options={[
                  { value: "all", label: "All statuses" },
                  ...employmentStatusOptions.map((option) => ({
                    value: option,
                    label: option,
                  })),
                ]}
              />
              <CustomSelect
                label="Country"
                value={country}
                onChange={setCountry}
                searchable
                searchPlaceholder="Search countries…"
                options={[
                  { value: "all", label: "All countries" },
                  ...countryOptions.map((option) => ({
                    value: option,
                    label: option,
                  })),
                ]}
              />
              <CustomSelect
                label="State"
                value={state}
                onChange={setState}
                options={[
                  { value: "all", label: "All states" },
                  ...nigeriaStateOptions.map((option) => ({
                    value: option,
                    label: option,
                  })),
                ]}
              />
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-muted">
                  Registration Date
                </span>
                <input
                  type="date"
                  value={registrationDate}
                  onChange={(event) => setRegistrationDate(event.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm text-navy outline-none focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
                />
              </label>
            </div>
          ) : null}
        </div>

        {loading && employees.length === 0 ? (
          <EmptyState
            title="Loading employees…"
            description="Fetching employee records from registered companies."
          />
        ) : employees.length === 0 ? (
          <EmptyState
            title="No employee records available."
            description="Employees added by registered companies will appear here."
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="We couldn't find any employees matching your search."
            description="Try another name, employee ID or company."
            actionLabel="Clear filters"
            onAction={clearFilters}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
                  <tr>
                    <th className="px-5 py-3 font-medium">Employee</th>
                    <th className="px-5 py-3 font-medium">Employee ID</th>
                    <th className="px-5 py-3 font-medium">Company</th>
                    <th className="px-5 py-3 font-medium">Employment Type</th>
                    <th className="px-5 py-3 font-medium">Job Title</th>
                    <th className="px-5 py-3 font-medium">Client Company</th>
                    <th className="px-5 py-3 font-medium">Date Added</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((employee) => (
                    <tr
                      key={employee.id}
                      className="border-t border-border align-top"
                    >
                      <td className="px-5 py-4">
                        <button
                          type="button"
                          onClick={() => openProfile(employee)}
                          className="flex items-start gap-3 text-left"
                        >
                          <span
                            className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
                            style={{ backgroundColor: employee.accent }}
                          >
                            {employee.initials}
                          </span>
                          <span>
                            <span className="block font-semibold text-navy">
                              {fullName(employee)}
                            </span>
                            <span className="block text-xs text-muted">
                              {employee.email}
                            </span>
                          </span>
                        </button>
                      </td>
                      <td className="px-5 py-4 font-medium text-navy">
                        {employee.employeeId}
                      </td>
                      <td className="px-5 py-4 text-navy">
                        {employee.companyName}
                      </td>
                      <td className="px-5 py-4">
                        <TypePill type={employee.employmentType} />
                      </td>
                      <td className="px-5 py-4 text-navy">{employee.jobTitle}</td>
                      <td className="px-5 py-4 text-muted">
                        {employee.clientCompany ?? "—"}
                      </td>
                      <td className="px-5 py-4 text-muted">
                        {employee.dateAdded}
                      </td>
                      <td className="px-5 py-4">
                        <StatusPill status={employee.employmentStatus} />
                      </td>
                      <td className="px-5 py-4">
                        <div
                          className="relative"
                          ref={menuOpenId === employee.id ? menuRef : undefined}
                        >
                          <button
                            type="button"
                            aria-label={`Actions for ${fullName(employee)}`}
                            onClick={() =>
                              setMenuOpenId((id) =>
                                id === employee.id ? null : employee.id,
                              )
                            }
                            className="rounded-lg border border-border px-2.5 py-1.5 text-navy hover:bg-surface"
                          >
                            ⋯
                          </button>
                          {menuOpenId === employee.id ? (
                            <div className="absolute right-0 z-10 mt-2 w-56 overflow-hidden rounded-xl border border-border bg-white py-1 shadow-[0_12px_30px_rgba(5,28,61,0.12)]">
                              <MenuItem
                                label="View Profile"
                                onClick={() => openProfile(employee)}
                              />
                              <MenuItem
                                label="View Company"
                                onClick={() => {
                                  setMenuOpenId(null);
                                  router.push(`/companies/${employee.companyId}`);
                                }}
                              />
                              <MenuItem
                                label="View Account Activity"
                                onClick={() => {
                                  setMenuOpenId(null);
                                  router.push(
                                    `/employees/${employee.id}?tab=activity`,
                                  );
                                }}
                              />
                              <div className="my-1 border-t border-border" />
                              <MenuItem
                                label="Restrict Platform Access"
                                tone="warning"
                                onClick={() => {
                                  setMenuOpenId(null);
                                  toast.info(
                                    "Platform access",
                                    "Access restriction is managed from company user administration.",
                                  );
                                }}
                              />
                            </div>
                          ) : null}
                        </div>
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
              itemLabel="employees"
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

function MenuItem({
  label,
  onClick,
  tone = "default",
}: {
  label: string;
  onClick: () => void;
  tone?: "default" | "warning";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`block w-full px-4 py-2.5 text-left text-sm font-medium hover:bg-surface ${
        tone === "warning" ? "text-warning" : "text-navy"
      }`}
    >
      {label}
    </button>
  );
}
