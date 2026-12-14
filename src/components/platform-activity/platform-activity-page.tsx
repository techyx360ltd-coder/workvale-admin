"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { CloseIcon } from "@/components/icons";
import { CustomSelect } from "@/components/ui/custom-select";
import { TablePagination } from "@/components/ui/table-pagination";
import {
  listPlatformActivity,
  type ApiPlatformActivityItem,
} from "@/lib/api";
import {
  activityCategoryOptions,
  activityQuickTabs,
  activityTimeRangeOptions,
  categoryForAction,
  formatActivityDateTime,
  formatRelativeActivityTime,
  getActivityStats,
  isWithinTimeRange,
  matchesQuickTab,
  type ActivityCategory,
  type ActivityQuickTab,
  type ActivityTimeRange,
  type PlatformActivityRecord,
} from "@/lib/demo-platform-activity";
import { toast } from "@/lib/toast";

const categoryStyles: Record<ActivityCategory, string> = {
  Companies: "bg-[#e8f4ff] text-[#1769ad]",
  Subscriptions: "bg-[#e8f9ea] text-primary",
  Verification: "bg-[#eef2ff] text-[#3b5bdb]",
  Invoices: "bg-[#fff4e5] text-warning",
  Payments: "bg-[#e8f9ea] text-primary",
  Invites: "bg-[#f3e8ff] text-[#7c3aed]",
  Plans: "bg-[#e8f4ff] text-[#1769ad]",
  Workforce: "bg-[#e8f9ea] text-primary",
  Categories: "bg-surface text-muted",
  Security: "bg-[#fdecee] text-danger",
  Other: "bg-surface text-muted",
};

function CategoryPill({ category }: { category: ActivityCategory }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${categoryStyles[category]}`}
    >
      {category}
    </span>
  );
}

function mapActivityItem(item: ApiPlatformActivityItem): PlatformActivityRecord {
  const createdAt =
    typeof item.createdAt === "string"
      ? item.createdAt
      : new Date(item.createdAt).toISOString();

  return {
    id: item.id,
    action: item.action,
    title: item.title,
    detail: item.detail,
    category: categoryForAction(item.action),
    organisationId: item.organisationId,
    organisationName: item.organisationName,
    actorName: item.actorName,
    actorEmail: item.actorEmail,
    createdAt,
  };
}

export function PlatformActivityPage() {
  const [items, setItems] = useState<PlatformActivityRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [quickTab, setQuickTab] = useState<ActivityQuickTab>("all");
  const [category, setCategory] = useState<ActivityCategory | "all">("all");
  const [timeRange, setTimeRange] = useState<ActivityTimeRange>("7d");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [detailTarget, setDetailTarget] =
    useState<PlatformActivityRecord | null>(null);

  const loadActivity = useCallback(async () => {
    setLoading(true);
    try {
      const response = await listPlatformActivity({ limit: 100 });
      setItems(response.items.map(mapActivityItem));
    } catch (error) {
      toast.error(
        "Could not load activity",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadActivity();
  }, [loadActivity]);

  const stats = useMemo(() => getActivityStats(items), [items]);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = new Date();

    return items.filter((item) => {
      if (!matchesQuickTab(item.category, quickTab)) return false;
      if (category !== "all" && item.category !== category) return false;
      if (!isWithinTimeRange(item.createdAt, timeRange, now)) return false;

      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.detail?.toLowerCase().includes(q) ?? false) ||
        (item.organisationName?.toLowerCase().includes(q) ?? false) ||
        (item.actorName?.toLowerCase().includes(q) ?? false) ||
        (item.actorEmail?.toLowerCase().includes(q) ?? false) ||
        item.action.toLowerCase().includes(q)
      );
    });
  }, [items, search, quickTab, category, timeRange]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    quickTab !== "all" ||
    category !== "all" ||
    timeRange !== "7d";

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [search, quickTab, category, timeRange, pageSize]);

  function clearFilters() {
    setSearch("");
    setQuickTab("all");
    setCategory("all");
    setTimeRange("7d");
    setPage(1);
  }

  return (
    <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
          Platform Activity
        </h1>
        <p className="mt-1.5 text-sm text-muted sm:text-base">
          Review recent admin actions across companies, billing, access, and
          catalog changes.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Events today"
          value={loading ? "—" : stats.today}
          hint="Recorded since midnight"
        />
        <StatCard
          label="Last 7 days"
          value={loading ? "—" : stats.week}
          hint="Rolling weekly volume"
        />
        <StatCard
          label="Companies touched"
          value={loading ? "—" : stats.companies}
          hint="Distinct organisations in feed"
        />
        <StatCard
          label="Unique actors"
          value={loading ? "—" : stats.actors}
          hint="Admins and invitees involved"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {activityQuickTabs.map((tab) => {
          const active = quickTab === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => setQuickTab(tab.value)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
                active
                  ? "bg-navy text-white"
                  : "bg-white text-muted ring-1 ring-border hover:text-navy"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full max-w-md">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by action, company, or actor..."
            className="h-11 w-full rounded-xl border border-border bg-white pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary"
          />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="w-full sm:w-44">
            <CustomSelect
              value={category}
              onChange={(value) =>
                setCategory(value as ActivityCategory | "all")
              }
              options={activityCategoryOptions.map((option) => ({
                value: option.value,
                label: option.label,
              }))}
              placement="bottom"
            />
          </div>
          <div className="w-full sm:w-40">
            <CustomSelect
              value={timeRange}
              onChange={(value) => setTimeRange(value as ActivityTimeRange)}
              options={activityTimeRangeOptions.map((option) => ({
                value: option.value,
                label: option.label,
              }))}
              placement="bottom"
            />
          </div>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="h-11 rounded-xl px-3 text-sm font-semibold text-primary hover:underline"
            >
              Clear filters
            </button>
          ) : null}
        </div>
      </div>

      <article className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold text-navy">Activity feed</h2>
          <p className="text-sm text-muted">
            {loading
              ? "Loading recent audit events…"
              : `${filtered.length} event${filtered.length === 1 ? "" : "s"} matching current filters.`}
          </p>
        </div>

        {loading ? (
          <div className="px-5 py-14 text-center text-sm text-muted">
            Loading activity…
          </div>
        ) : paged.length === 0 ? (
          <div className="px-5 py-14 text-center text-sm text-muted">
            {items.length === 0
              ? "No platform activity recorded yet."
              : "No activity matches these filters yet."}
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {paged.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => setDetailTarget(item)}
                  className="flex w-full items-start gap-4 px-5 py-4 text-left transition hover:bg-surface/60"
                >
                  <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-primary" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-navy">
                        {item.title}
                      </p>
                      <CategoryPill category={item.category} />
                    </div>
                    {item.detail ? (
                      <p className="mt-1 text-sm text-muted">{item.detail}</p>
                    ) : null}
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                      {item.organisationId && item.organisationName ? (
                        <Link
                          href={`/companies/${item.organisationId}`}
                          onClick={(event) => event.stopPropagation()}
                          className="font-semibold text-primary hover:underline"
                        >
                          {item.organisationName}
                        </Link>
                      ) : (
                        <span>Platform-wide</span>
                      )}
                      <span aria-hidden>·</span>
                      <span>{item.actorName ?? "System"}</span>
                      <span aria-hidden>·</span>
                      <span title={formatActivityDateTime(item.createdAt)}>
                        {formatRelativeActivityTime(item.createdAt)}
                      </span>
                    </div>
                  </div>
                  <span className="hidden shrink-0 text-xs text-muted sm:block">
                    {formatActivityDateTime(item.createdAt)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        <TablePagination
          page={currentPage}
          pageSize={pageSize}
          totalItems={filtered.length}
          itemLabel="events"
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </article>

      {detailTarget ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy/40 p-4 sm:items-center">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="activity-detail-title"
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-[0_24px_60px_rgba(5,28,61,0.18)]"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                  Activity detail
                </p>
                <h3
                  id="activity-detail-title"
                  className="mt-1 text-lg font-semibold text-navy"
                >
                  {detailTarget.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailTarget(null)}
                aria-label="Close"
                className="rounded-lg p-1.5 text-primary transition hover:bg-primary/10"
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4">
              <CategoryPill category={detailTarget.category} />
            </div>

            <dl className="mt-5 space-y-3 text-sm">
              <DetailRow label="Action" value={detailTarget.action} mono />
              <DetailRow
                label="Detail"
                value={detailTarget.detail ?? "—"}
              />
              <DetailRow
                label="Company"
                value={
                  detailTarget.organisationId && detailTarget.organisationName ? (
                    <Link
                      href={`/companies/${detailTarget.organisationId}`}
                      className="font-semibold text-primary hover:underline"
                    >
                      {detailTarget.organisationName}
                    </Link>
                  ) : (
                    "Platform-wide"
                  )
                }
              />
              <DetailRow
                label="Actor"
                value={
                  detailTarget.actorName
                    ? `${detailTarget.actorName}${
                        detailTarget.actorEmail
                          ? ` · ${detailTarget.actorEmail}`
                          : ""
                      }`
                    : "System"
                }
              />
              <DetailRow
                label="When"
                value={`${formatRelativeActivityTime(detailTarget.createdAt)} · ${formatActivityDateTime(detailTarget.createdAt)}`}
              />
            </dl>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: number | string;
  hint: string;
}) {
  return (
    <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight text-navy">{value}</p>
      <p className="mt-2 text-xs font-medium text-muted">{hint}</p>
    </article>
  );
}

function DetailRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="grid gap-1 sm:grid-cols-[120px_1fr] sm:gap-3">
      <dt className="text-muted">{label}</dt>
      <dd
        className={`font-medium text-navy ${
          mono ? "break-all font-mono text-xs" : ""
        }`}
      >
        {value}
      </dd>
    </div>
  );
}
