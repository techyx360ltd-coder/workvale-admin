"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { getPlatformEmployee } from "@/lib/api";
import {
  fullName,
  mapApiPlatformEmployee,
  type EmployeeRecord,
  type EmploymentStatus,
  type PlatformAccess,
} from "@/lib/demo-employees";
import { toast } from "@/lib/toast";

export type EmployeeTab =
  | "overview"
  | "personal"
  | "employment"
  | "deployment"
  | "documents"
  | "activity";

const tabs: { id: EmployeeTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "personal", label: "Personal Information" },
  { id: "employment", label: "Employment Details" },
  { id: "deployment", label: "Company & Deployment" },
  { id: "documents", label: "Documents" },
  { id: "activity", label: "Account Activity" },
];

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

function formatDay(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(
    value.includes("T") ? value : `${value}T00:00:00`,
  );
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function EmployeeDetailPage({ employeeId }: { employeeId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as EmployeeTab | null) ?? "overview";
  const [tab, setTab] = useState<EmployeeTab>(
    tabs.some((item) => item.id === initialTab) ? initialTab : "overview",
  );
  const [employee, setEmployee] = useState<EmployeeRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [platformAccess, setPlatformAccess] = useState<PlatformAccess>("Enabled");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const detail = await getPlatformEmployee(employeeId);
        if (cancelled) return;
        const mapped = mapApiPlatformEmployee(detail);
        setEmployee(mapped);
        setPlatformAccess(mapped.platformAccess);
      } catch (error) {
        if (!cancelled) {
          setEmployee(null);
          toast.error(
            "Unable to load employee",
            error instanceof Error ? error.message : "Please try again.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [employeeId]);

  if (loading) {
    return (
      <div className="px-6 pt-8 pb-8 lg:px-8">
        <div className="rounded-2xl border border-border bg-white p-8 text-center">
          <h1 className="text-xl font-semibold text-navy">Loading employee…</h1>
          <p className="mt-2 text-sm text-muted">
            Fetching the platform employee record.
          </p>
        </div>
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="px-6 pt-8 pb-8 lg:px-8">
        <div className="rounded-2xl border border-border bg-white p-8 text-center">
          <h1 className="text-xl font-semibold text-navy">Employee not found</h1>
          <p className="mt-2 text-sm text-muted">
            This employee record is not currently associated with an active company.
          </p>
          <Link
            href="/employees"
            className="mt-5 inline-flex rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            Back to Employees
          </Link>
        </div>
      </div>
    );
  }

  function changeTab(next: EmployeeTab) {
    setTab(next);
    const href =
      next === "overview"
        ? `/employees/${employeeId}`
        : `/employees/${employeeId}?tab=${next}`;
    router.replace(href);
  }

  function toggleAccess() {
    toast.info(
      "Platform access",
      "Access restriction is managed from company user administration.",
    );
  }

  const documents = employee.documents ?? [];
  const deployments = employee.deployments ?? [];

  return (
    <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-start gap-4">
          <span
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-sm font-bold text-white"
            style={{ backgroundColor: employee.accent }}
          >
            {employee.initials}
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-sans text-2xl font-semibold text-navy">
                {fullName(employee)}
              </h1>
              <StatusPill status={employee.employmentStatus} />
            </div>
            <p className="mt-1 text-sm text-muted">
              {employee.employeeId} · {employee.companyName} · {employee.jobTitle}
            </p>
            <p className="mt-1 text-sm text-muted">
              {employee.employmentType}
              {employee.clientCompany
                ? ` · Client: ${employee.clientCompany}`
                : ""}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/companies/${employee.companyId}`}
            className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
          >
            View Company
          </Link>
          <button
            type="button"
            onClick={toggleAccess}
            className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
          >
            {platformAccess === "Enabled"
              ? "Restrict Platform Access"
              : "Restore Platform Access"}
          </button>
        </div>
      </div>

      {platformAccess === "Restricted" ? (
        <div className="rounded-xl border border-[#f5c2c0] bg-[#fdecee] px-4 py-3 text-sm font-medium text-danger">
          This employee does not have a Workvale login linked yet.
        </div>
      ) : null}

      <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <div className="flex gap-1 overflow-x-auto border-b border-border px-3 pt-3">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => changeTab(item.id)}
              className={`rounded-t-xl px-4 py-2.5 text-sm font-semibold whitespace-nowrap transition ${
                tab === item.id
                  ? "bg-surface text-primary"
                  : "text-muted hover:text-navy"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="p-6">
          {tab === "overview" ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <InfoCard label="Employment type" value={employee.employmentType} />
              <InfoCard label="Current status" value={employee.employmentStatus} />
              <InfoCard
                label="Workvale account"
                value={employee.hasWorkvaleAccount ? "Provisioned" : "No login"}
              />
              <InfoCard label="Managing company" value={employee.companyName} />
              <InfoCard
                label="Client company"
                value={employee.clientCompany ?? "Not deployed to a client"}
              />
              <InfoCard label="Platform access" value={platformAccess} />
            </div>
          ) : null}

          {tab === "personal" ? (
            <div className="grid gap-4 md:grid-cols-2">
              <InfoCard label="Full name" value={fullName(employee)} />
              <InfoCard label="Email" value={employee.email} />
              <InfoCard label="Phone" value={employee.phone} />
              <InfoCard label="Country" value={employee.country} />
              <InfoCard label="State" value={employee.state} />
              <Note>
                Sensitive information such as bank details, salary information and
                identification documents are restricted for platform administrators.
              </Note>
            </div>
          ) : null}

          {tab === "employment" ? (
            <div className="grid gap-4 md:grid-cols-2">
              <InfoCard label="Employment type" value={employee.employmentType} />
              <InfoCard label="Job title" value={employee.jobTitle} />
              <InfoCard label="Employer (managing company)" value={employee.companyName} />
              <InfoCard label="Employment start date" value={employee.startDate} />
              <InfoCard label="Date added to Workvale" value={employee.dateAdded} />
              <InfoCard label="Employment status" value={employee.employmentStatus} />
              <Note>
                Employment statuses reflect the source company&apos;s records.
                Platform Admin should not independently alter employment decisions.
              </Note>
            </div>
          ) : null}

          {tab === "deployment" ? (
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <InfoCard label="Managing company" value={employee.companyName} />
                <InfoCard
                  label="Active client"
                  value={employee.clientCompany ?? "—"}
                />
                <InfoCard label="Department" value={employee.department} />
                <InfoCard label="Work location" value={employee.workLocation} />
              </div>
              {deployments.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-navy">Deployment history</p>
                  {deployments.map((deployment) => (
                    <div
                      key={deployment.id}
                      className="rounded-xl border border-border bg-surface px-4 py-3 text-sm text-navy"
                    >
                      <p className="font-semibold">
                        {deployment.clientName ?? "Client"} · {deployment.status}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        {deployment.departmentName ?? "—"} ·{" "}
                        {deployment.locationName ?? "—"} ·{" "}
                        {formatDay(deployment.startDate)}
                        {deployment.endDate
                          ? ` → ${formatDay(deployment.endDate)}`
                          : ""}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <Note>No deployment history recorded for this employee.</Note>
              )}
            </div>
          ) : null}

          {tab === "documents" ? (
            <div className="space-y-3">
              <p className="text-sm text-muted">
                Document visibility is permission-gated. Only non-sensitive metadata
                is shown here.
              </p>
              {documents.length === 0 ? (
                <div className="rounded-xl border border-border bg-surface px-4 py-3 text-sm text-muted">
                  No document metadata available.
                </div>
              ) : (
                documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="rounded-xl border border-border bg-surface px-4 py-3 text-sm text-navy"
                  >
                    {doc.name} · {doc.type} · {formatDay(doc.uploadedAt)}
                  </div>
                ))
              )}
              <Note>
                Identification documents and payroll files remain restricted and
                auditable where platform support genuinely requires access.
              </Note>
            </div>
          ) : null}

          {tab === "activity" ? (
            <div className="space-y-3">
              <ActivityRow
                title="Employee record created"
                detail={`Added by ${employee.companyName}`}
                time={employee.dateAdded}
              />
              <ActivityRow
                title="Workvale account"
                detail={
                  employee.hasWorkvaleAccount
                    ? "Employee self-service account provisioned"
                    : "No Workvale login associated with this record"
                }
                time={employee.dateAdded}
              />
              <ActivityRow
                title="Last login"
                detail={employee.lastLogin ?? "No login activity recorded"}
                time={employee.lastLogin ?? "—"}
              />
              <ActivityRow
                title="Platform access"
                detail={
                  platformAccess === "Restricted"
                    ? "No linked Workvale login"
                    : "Login linked to this employee record"
                }
                time="Current"
              />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface px-4 py-3">
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className="mt-1 text-sm font-semibold text-navy">{value}</p>
    </div>
  );
}

function Note({ children }: { children: ReactNode }) {
  return (
    <div className="md:col-span-2 rounded-xl border border-border bg-white px-4 py-3 text-sm text-muted">
      {children}
    </div>
  );
}

function ActivityRow({
  title,
  detail,
  time,
}: {
  title: string;
  detail: string;
  time: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border pb-3 last:border-0 last:pb-0">
      <div>
        <p className="text-sm font-semibold text-navy">{title}</p>
        <p className="text-xs text-muted">{detail}</p>
      </div>
      <span className="shrink-0 text-xs text-muted">{time}</span>
    </div>
  );
}
