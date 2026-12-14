"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  InviteFunnelBars,
  OrgsGrowthChart,
  StatusDonut,
} from "@/components/dashboard/charts";
import { CustomSelect } from "@/components/ui/custom-select";
import { dashboardKpis } from "@/lib/demo-dashboard";
import {
  listInvites,
  listOrganisations,
  listPlatformActivity,
  type ApiInvite,
  type ApiInviteStats,
  type ApiOrganisation,
  type ApiPlatformActivityItem,
} from "@/lib/api";
import { dashboardStatusFromOrganisation } from "@/lib/map-organisation";
import {
  buildOrgGrowthSeries,
  orgGrowthRangeHint,
  orgGrowthRangeOptions,
  type OrgGrowthRange,
} from "@/lib/org-growth-series";
import { toast } from "@/lib/toast";

const emptyInviteStats: ApiInviteStats = {
  pending: 0,
  accepted: 0,
  expired: 0,
  revoked: 0,
  sent: 0,
};

function DeltaBadge({ value }: { value: string }) {
  const positive = value.startsWith("+");
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
        positive ? "bg-[#e8f9ea] text-primary" : "bg-surface text-muted"
      }`}
    >
      {value}
    </span>
  );
}

function StatusPill({ status }: { status: "Active" | "Pending" | "Suspended" }) {
  const styles = {
    Active: "bg-[#e8f9ea] text-primary",
    Pending: "bg-[#fff4e5] text-warning",
    Suspended: "bg-[#fdecee] text-danger",
  }[status];

  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${styles}`}>
      {status}
    </span>
  );
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatRelativeTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  const diffMs = date.getTime() - Date.now();
  const diffMinutes = Math.round(diffMs / 60_000);
  const absMinutes = Math.abs(diffMinutes);
  const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

  if (absMinutes < 60) {
    return formatter.format(diffMinutes, "minute");
  }

  const diffHours = Math.round(diffMinutes / 60);
  if (Math.abs(diffHours) < 24) {
    return formatter.format(diffHours, "hour");
  }

  const diffDays = Math.round(diffHours / 24);
  if (Math.abs(diffDays) < 30) {
    return formatter.format(diffDays, "day");
  }

  const diffMonths = Math.round(diffDays / 30);
  if (Math.abs(diffMonths) < 12) {
    return formatter.format(diffMonths, "month");
  }

  return formatter.format(Math.round(diffMonths / 12), "year");
}

export function DashboardHome() {
  const { health } = dashboardKpis;
  const [organisations, setOrganisations] = useState<ApiOrganisation[]>([]);
  const [loadingOrgs, setLoadingOrgs] = useState(true);
  const [invites, setInvites] = useState<ApiInvite[]>([]);
  const [inviteStats, setInviteStats] =
    useState<ApiInviteStats>(emptyInviteStats);
  const [loadingInvites, setLoadingInvites] = useState(true);
  const [recentActivity, setRecentActivity] = useState<
    ApiPlatformActivityItem[]
  >([]);
  const [loadingActivity, setLoadingActivity] = useState(true);
  const [growthRange, setGrowthRange] = useState<OrgGrowthRange>("year");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoadingOrgs(true);
    void listOrganisations()
      .then((data) => {
        if (!cancelled) setOrganisations(data);
      })
      .catch((error) => {
        if (!cancelled) {
          toast.error(
            "Could not load organisations",
            error instanceof Error ? error.message : "Please try again.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingOrgs(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoadingInvites(true);
    void listInvites()
      .then((data) => {
        if (!cancelled) {
          setInvites(data.items);
          setInviteStats(data.stats);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          toast.error(
            "Could not load invites",
            error instanceof Error ? error.message : "Please try again.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingInvites(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoadingActivity(true);
    void listPlatformActivity({ limit: 8 })
      .then((data) => {
        if (!cancelled) setRecentActivity(data.items);
      })
      .catch((error) => {
        if (!cancelled) {
          toast.error(
            "Could not load recent activity",
            error instanceof Error ? error.message : "Please try again.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingActivity(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const orgStats = useMemo(() => {
    const active = organisations.filter((org) => org.status === "active").length;
    const pending = organisations.filter(
      (org) =>
        org.status === "pending" || org.verificationStatus === "pending",
    ).length;
    const suspended = organisations.filter(
      (org) => org.status === "suspended",
    ).length;
    const total = organisations.length || 1;
    return {
      total: organisations.length,
      active,
      pending,
      suspended,
      activeShare: Math.round((active / total) * 100),
      pendingShare: Math.round((pending / total) * 100),
      suspendedShare: Math.round((suspended / total) * 100),
    };
  }, [organisations]);

  const orgStatusMix = useMemo(
    () => [
      { name: "Active", value: orgStats.active, color: "#08BB1E" },
      { name: "Pending", value: orgStats.pending, color: "#A8E6B0" },
      { name: "Suspended", value: orgStats.suspended, color: "#FF9500" },
    ],
    [orgStats],
  );

  const recentOrganisations = useMemo(
    () =>
      organisations.slice(0, 6).map((org) => ({
        id: org.id,
        name: org.name,
        slug: org.slug,
        owner: org.email ?? "—",
        users: org.employeesManaged,
        status: dashboardStatusFromOrganisation(org),
        createdAt: formatDate(org.createdAt),
      })),
    [organisations],
  );

  const orgGrowthSeries = useMemo(
    () =>
      buildOrgGrowthSeries(
        organisations.map((org) => org.createdAt),
        growthRange,
        { customFrom, customTo },
      ),
    [organisations, growthRange, customFrom, customTo],
  );

  const inviteFunnel = useMemo(
    () => [
      { name: "Sent", value: inviteStats.sent, color: "#08BB1E" },
      { name: "Accepted", value: inviteStats.accepted, color: "#079E1A" },
      { name: "Expired", value: inviteStats.expired, color: "#FF9500" },
    ],
    [inviteStats],
  );

  const inviteBarShares = useMemo(() => {
    const total = Math.max(1, inviteStats.sent);
    return {
      accepted: Math.round((inviteStats.accepted / total) * 100),
      pending: Math.round((inviteStats.pending / total) * 100),
      expired: Math.round((inviteStats.expired / total) * 100),
    };
  }, [inviteStats]);

  const attentionItems = useMemo(() => {
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    const inviteAlerts = invites
      .filter((invite) => invite.status === "pending")
      .map((invite) => {
        const expiresAt = new Date(invite.expiresAt).getTime();
        const hoursLeft = Math.max(0, Math.round((expiresAt - now) / 3_600_000));
        return {
          id: `invite-${invite.id}`,
          title:
            hoursLeft <= 24
              ? `${invite.email} invite expires in ${hoursLeft}h`
              : `${invite.email} invite is pending`,
          meta: invite.organisationName
            ? `Invite • ${invite.organisationName}`
            : "Invite • Pending acceptance",
          tone: "warning" as const,
          sort: expiresAt,
        };
      })
      .sort((a, b) => a.sort - b.sort);

    const orgAlerts = organisations
      .filter(
        (org) =>
          org.status === "suspended" || org.verificationStatus === "pending",
      )
      .map((org) => ({
        id: `org-${org.id}`,
        title:
          org.status === "suspended"
            ? `${org.name} is suspended`
            : `${org.name} awaits verification`,
        meta:
          org.status === "suspended"
            ? "Organisation • Needs review"
            : "Verification • Pending review",
        tone:
          org.status === "suspended"
            ? ("danger" as const)
            : ("warning" as const),
        sort: org.status === "suspended" ? now - dayMs : now,
      }));

    return [...inviteAlerts, ...orgAlerts]
      .sort((a, b) => a.sort - b.sort)
      .slice(0, 5);
  }, [invites, organisations]);

  return (
    <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
      <div>
        <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
          Welcome, Workvale Admin 👋
        </h1>
        <p className="mt-1.5 text-sm text-muted sm:text-base">
          What would you like to do today?
        </p>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,0.9fr)]">
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
              <div className="mb-4 flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted">Active organisations</p>
                  <p className="mt-1 text-3xl font-bold tracking-tight text-navy">
                    {loadingOrgs ? "—" : orgStats.active}
                  </p>
                </div>
                <DeltaBadge value={`${orgStats.total} total`} />
              </div>
              <div className="mb-3 flex h-2 overflow-hidden rounded-full bg-surface">
                <span
                  className="bg-primary"
                  style={{ width: `${orgStats.activeShare}%` }}
                />
                <span
                  className="bg-[#A8E6B0]"
                  style={{ width: `${orgStats.pendingShare}%` }}
                />
                <span
                  className="bg-warning"
                  style={{ width: `${orgStats.suspendedShare}%` }}
                />
              </div>
              <div className="flex flex-wrap gap-4 text-xs text-muted">
                <span>
                  <i className="mr-1.5 inline-block h-2 w-2 rounded-full bg-primary" />
                  Active {orgStats.active}
                </span>
                <span>
                  <i className="mr-1.5 inline-block h-2 w-2 rounded-full bg-[#A8E6B0]" />
                  Pending {orgStats.pending}
                </span>
                <span>
                  <i className="mr-1.5 inline-block h-2 w-2 rounded-full bg-warning" />
                  Suspended {orgStats.suspended}
                </span>
              </div>
            </article>

            <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
              <div className="mb-4 flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted">Pending invites</p>
                  <p className="mt-1 text-3xl font-bold tracking-tight text-navy">
                    {loadingInvites ? "—" : inviteStats.pending}
                  </p>
                </div>
                <DeltaBadge value={`${inviteStats.sent} sent`} />
              </div>
              <div className="mb-3 flex h-2 overflow-hidden rounded-full bg-surface">
                <span
                  className="bg-primary"
                  style={{ width: `${inviteBarShares.accepted}%` }}
                />
                <span
                  className="bg-[#079E1A]"
                  style={{ width: `${inviteBarShares.pending}%` }}
                />
                <span
                  className="bg-warning"
                  style={{ width: `${inviteBarShares.expired}%` }}
                />
              </div>
              <div className="flex flex-wrap gap-4 text-xs text-muted">
                <span>Sent {inviteStats.sent}</span>
                <span>Accepted {inviteStats.accepted}</span>
                <span>Expired {inviteStats.expired}</span>
              </div>
            </article>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
              <p className="text-sm text-muted">Suspended organisations</p>
              <p className="mt-1 text-3xl font-bold text-navy">
                {loadingOrgs ? "—" : orgStats.suspended}
              </p>
              <p className="mt-2 text-xs text-muted">From live company records</p>
            </article>
            <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
              <p className="text-sm text-muted">Platform health</p>
              <p className="mt-1 text-3xl font-bold text-primary">{health.label}</p>
              <p className="mt-2 text-xs text-muted">
                {health.servicesUp}/{health.servicesTotal} services up
              </p>
            </article>
          </div>

          <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-navy">
                  Organisations over time
                </h2>
                <p className="text-sm text-muted">
                  {orgGrowthRangeHint(growthRange, customFrom, customTo)}
                </p>
              </div>
              <div className="w-full sm:w-44">
                <CustomSelect
                  value={growthRange}
                  onChange={(value) =>
                    setGrowthRange(value as OrgGrowthRange)
                  }
                  options={orgGrowthRangeOptions.map((option) => ({
                    value: option.value,
                    label: option.label,
                  }))}
                  placement="bottom"
                />
              </div>
            </div>
            {growthRange === "custom" ? (
              <div className="mb-4 grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-medium text-muted">
                    From
                  </span>
                  <input
                    type="date"
                    value={customFrom}
                    onChange={(event) => setCustomFrom(event.target.value)}
                    className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm text-navy outline-none focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-xs font-medium text-muted">
                    To
                  </span>
                  <input
                    type="date"
                    value={customTo}
                    onChange={(event) => setCustomTo(event.target.value)}
                    className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm text-navy outline-none focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
                  />
                </label>
              </div>
            ) : null}
            {loadingOrgs ? (
              <div className="flex h-[260px] items-center justify-center text-sm text-muted">
                Loading growth chart…
              </div>
            ) : (
              <OrgsGrowthChart data={orgGrowthSeries} />
            )}
          </article>

          <article className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 className="text-base font-semibold text-navy">
                Recent organisations
              </h2>
              <Link
                href="/companies"
                className="text-sm font-semibold text-primary hover:underline"
              >
                View all
              </Link>
            </div>
            {loadingOrgs ? (
              <div className="px-5 py-10 text-center text-sm text-muted">
                Loading organisations…
              </div>
            ) : recentOrganisations.length === 0 ? (
              <div className="px-5 py-10 text-center text-sm text-muted">
                No companies yet.{" "}
                <Link
                  href="/companies/new"
                  className="font-semibold text-primary hover:underline"
                >
                  Add a company
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-left text-sm">
                  <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
                    <tr>
                      <th className="px-5 py-3 font-medium">Organisation</th>
                      <th className="px-5 py-3 font-medium">Email</th>
                      <th className="px-5 py-3 font-medium">Employees</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 font-medium">Created</th>
                      <th className="px-5 py-3 font-medium" />
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrganisations.map((org) => (
                      <tr key={org.id} className="border-t border-border">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-navy">{org.name}</p>
                          <p className="text-xs text-muted">{org.slug}</p>
                        </td>
                        <td className="px-5 py-4 text-muted">{org.owner}</td>
                        <td className="px-5 py-4 text-navy">{org.users}</td>
                        <td className="px-5 py-4">
                          <StatusPill status={org.status} />
                        </td>
                        <td className="px-5 py-4 text-muted">{org.createdAt}</td>
                        <td className="px-5 py-4 text-right">
                          <Link
                            href={`/companies/${org.id}`}
                            className="inline-flex rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-navy hover:bg-surface"
                          >
                            View
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </article>
        </div>

        <div className="space-y-4">
          <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
            <h2 className="mb-1 text-base font-semibold text-navy">
              Organisation status
            </h2>
            <p className="mb-4 text-sm text-muted">
              Active / pending / suspended mix
            </p>
            <StatusDonut data={orgStatusMix} />
            <div className="mt-4 space-y-2">
              {orgStatusMix.map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between text-sm"
                >
                  <span className="flex items-center gap-2 text-muted">
                    <i
                      className="inline-block h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    {item.name}
                  </span>
                  <span className="font-semibold text-navy">{item.value}</span>
                </div>
              ))}
            </div>
          </article>

          <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
            <h2 className="mb-1 text-base font-semibold text-navy">
              Invite funnel
            </h2>
            <p className="mb-4 text-sm text-muted">Sent → accepted → expired</p>
            {loadingInvites ? (
              <p className="text-sm text-muted">Loading invite funnel…</p>
            ) : (
              <InviteFunnelBars data={inviteFunnel} />
            )}
          </article>

          <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
            <h2 className="mb-4 text-base font-semibold text-navy">
              Needs attention
            </h2>
            {attentionItems.length === 0 ? (
              <p className="text-sm text-muted">Nothing needs attention right now.</p>
            ) : (
              <ul className="space-y-3">
                {attentionItems.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-xl border border-border bg-surface px-3 py-3"
                  >
                    <p className="text-sm font-semibold text-navy">{item.title}</p>
                    <p
                      className={`mt-1 text-xs font-medium ${
                        item.tone === "danger" ? "text-danger" : "text-warning"
                      }`}
                    >
                      {item.meta}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </article>

          <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
            <h2 className="mb-4 text-base font-semibold text-navy">
              Recent activity
            </h2>
            {loadingActivity ? (
              <p className="text-sm text-muted">Loading activity…</p>
            ) : recentActivity.length === 0 ? (
              <p className="text-sm text-muted">No recent activity yet.</p>
            ) : (
              <ul className="space-y-4">
                {recentActivity.map((item) => (
                  <li
                    key={item.id}
                    className="border-b border-border pb-3 last:border-0 last:pb-0"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-navy">
                          {item.title}
                        </p>
                        {item.detail ? (
                          <p className="text-xs text-muted">{item.detail}</p>
                        ) : null}
                      </div>
                      <span className="shrink-0 text-xs text-muted">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </article>
        </div>
      </div>
    </div>
  );
}
