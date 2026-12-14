"use client";

import {
  FormEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { FieldSelect } from "@/components/companies/form-fields";
import { CustomSelect } from "@/components/ui/custom-select";
import { RowActionsMenu } from "@/components/ui/row-actions-menu";
import { TablePagination } from "@/components/ui/table-pagination";
import {
  cancelCompanySubscription,
  listCompanySubscriptions,
  listSubscriptionPlans,
  markCompanySubscriptionPaid,
  reactivateCompanySubscription,
  updateCompanySubscription,
  type ApiCompanySubscription,
  type ApiCompanySubscriptionStats,
  type ApiSubscriptionPlan,
} from "@/lib/api";
import {
  formatSubscriptionAmount,
  statusFilterOptions,
  subscriptionQuickTabs,
  type BillingCycle,
  type CompanySubscriptionRecord,
  type SubscriptionQuickTab,
} from "@/lib/demo-company-subscriptions";
import {
  formatPlanPrice,
  planAccentStyles,
  type PlanAccent,
} from "@/lib/demo-subscription-plans";
import type { SubscriptionStatus } from "@/lib/demo-companies";
import { toast } from "@/lib/toast";

type ConfirmAction = "cancel" | "reactivate" | "mark_paid" | null;

type ChangePlanForm = {
  planSlug: string;
  billingCycle: BillingCycle;
};

type CatalogOption = {
  slug: string;
  name: string;
  monthlyPrice: number;
  annualPrice: number;
  employeeAllowance: number;
  accent: PlanAccent;
  status: "active" | "inactive";
};

const accentValues = new Set<PlanAccent>([
  "sky",
  "green",
  "teal",
  "navy",
  "amber",
  "rose",
]);

function formatDisplayDate(value: string | null | undefined) {
  if (!value) return "—";
  const iso = value.length === 10 ? `${value}T12:00:00` : value;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function mapAccent(value: string | null | undefined): PlanAccent {
  return accentValues.has(value as PlanAccent) ? (value as PlanAccent) : "sky";
}

function mapStatus(
  status: ApiCompanySubscription["subscriptionStatus"],
): SubscriptionStatus {
  if (status === "trial") return "Trial";
  if (status === "past_due" || status === "pending_payment") return "Past due";
  if (status === "cancelled") return "Cancelled";
  return "Active";
}

function mapBillingCycle(
  value: ApiCompanySubscription["billingCycleNormalized"] | string | null,
): BillingCycle {
  return value === "Annually" ? "Annually" : "Monthly";
}

function mapSubscription(
  item: ApiCompanySubscription,
): CompanySubscriptionRecord {
  const billingCycle = mapBillingCycle(
    item.billingCycleNormalized ?? item.billingCycle,
  );
  return {
    id: item.id,
    companyId: item.organisationId,
    companyName: item.name,
    companyEmail: item.email ?? "",
    companyInitials: item.initials || "CO",
    companyAccent:
      item.secondaryColour || item.primaryColour || "#051c3d",
    plan: item.planName || item.subscriptionPlan || "Unassigned",
    planSlug: (item.subscriptionPlan || "").toLowerCase(),
    planAccent: mapAccent(item.planAccent),
    status: mapStatus(item.subscriptionStatus),
    billingCycle,
    amount: item.amount ?? 0,
    currency: "NGN",
    seatsAllowance: item.employeeAllowance ?? 0,
    seatsUsed: item.seatsUsed,
    startedAt: formatDisplayDate(item.subscriptionStartDate),
    startedAtIso: item.subscriptionStartDate ?? "",
    renewsAt: formatDisplayDate(item.subscriptionRenewsAt),
    renewsAtIso: item.subscriptionRenewsAt ?? "",
    lastPaymentAt: item.subscriptionLastPaymentAt
      ? formatDisplayDate(item.subscriptionLastPaymentAt)
      : null,
    autoRenew: item.subscriptionAutoRenew,
  };
}

function mapCatalogPlan(plan: ApiSubscriptionPlan): CatalogOption {
  return {
    slug: plan.slug,
    name: plan.name,
    monthlyPrice: Number(plan.monthlyPrice) || 0,
    annualPrice: Number(plan.annualPrice) || 0,
    employeeAllowance: plan.employeeAllowance,
    accent: mapAccent(plan.accent),
    status: plan.status,
  };
}

function StatusPill({ status }: { status: SubscriptionStatus }) {
  const styles: Record<SubscriptionStatus, string> = {
    Active: "bg-[#e8f9ea] text-primary",
    Trial: "bg-[#e8f4ff] text-[#1769ad]",
    "Past due": "bg-[#fff4e5] text-warning",
    Cancelled: "bg-[#fdecee] text-danger",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function PlanPill({
  plan,
  accent,
}: {
  plan: string;
  accent: PlanAccent;
}) {
  const styles = planAccentStyles[accent] ?? planAccentStyles.sky;
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles.badge}`}
    >
      {plan}
    </span>
  );
}

function priceForCatalog(plan: CatalogOption | undefined, cycle: BillingCycle) {
  if (!plan) return 0;
  if (plan.monthlyPrice <= 0 && plan.annualPrice <= 0) return 0;
  return cycle === "Annually" ? plan.annualPrice : plan.monthlyPrice;
}

export function CompanySubscriptionsPage() {
  const router = useRouter();
  const [subscriptions, setSubscriptions] = useState<
    CompanySubscriptionRecord[]
  >([]);
  const [serverStats, setServerStats] =
    useState<ApiCompanySubscriptionStats | null>(null);
  const [catalogPlans, setCatalogPlans] = useState<CatalogOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [search, setSearch] = useState("");
  const [quickTab, setQuickTab] = useState<SubscriptionQuickTab>("all");
  const [plan, setPlan] = useState<string>("all");
  const [status, setStatus] = useState<SubscriptionStatus | "all">("all");
  const [billingCycle, setBillingCycle] = useState<BillingCycle | "all">(
    "all",
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [changeTarget, setChangeTarget] =
    useState<CompanySubscriptionRecord | null>(null);
  const [changeForm, setChangeForm] = useState<ChangePlanForm>({
    planSlug: "growth",
    billingCycle: "Monthly",
  });
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [confirmTarget, setConfirmTarget] =
    useState<CompanySubscriptionRecord | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [subscriptionsResponse, plansResponse] = await Promise.all([
        listCompanySubscriptions(),
        listSubscriptionPlans(),
      ]);
      setSubscriptions(subscriptionsResponse.items.map(mapSubscription));
      setServerStats(subscriptionsResponse.stats);
      setCatalogPlans(plansResponse.map(mapCatalogPlan));
    } catch (error) {
      toast.error(
        "Could not load subscriptions",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const stats = useMemo(() => {
    if (serverStats) {
      return {
        total: serverStats.total,
        active: serverStats.active,
        trial: serverStats.trial,
        pastDue: serverStats.pastDue + serverStats.pendingPayment,
        mrr: Math.round(serverStats.estimatedMrr),
      };
    }
    return { total: 0, active: 0, trial: 0, pastDue: 0, mrr: 0 };
  }, [serverStats]);

  const assignablePlans = useMemo(
    () => catalogPlans.filter((item) => item.status === "active"),
    [catalogPlans],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subscriptions.filter((item) => {
      if (quickTab === "active" && item.status !== "Active") return false;
      if (quickTab === "trial" && item.status !== "Trial") return false;
      if (quickTab === "past_due" && item.status !== "Past due") return false;
      if (quickTab === "cancelled" && item.status !== "Cancelled") return false;
      if (plan !== "all" && item.planSlug !== plan) return false;
      if (status !== "all" && item.status !== status) return false;
      if (billingCycle !== "all" && item.billingCycle !== billingCycle) {
        return false;
      }
      if (!q) return true;
      return (
        item.companyName.toLowerCase().includes(q) ||
        item.companyEmail.toLowerCase().includes(q) ||
        item.plan.toLowerCase().includes(q) ||
        item.planSlug.toLowerCase().includes(q)
      );
    });
  }, [subscriptions, search, quickTab, plan, status, billingCycle]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    quickTab !== "all" ||
    plan !== "all" ||
    status !== "all" ||
    billingCycle !== "all";

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [search, quickTab, plan, status, billingCycle, pageSize]);

  function clearFilters() {
    setSearch("");
    setQuickTab("all");
    setPlan("all");
    setStatus("all");
    setBillingCycle("all");
    setPage(1);
  }

  function openCompany(companyId: string) {
    router.push(`/companies/${companyId}`);
  }

  function openChangePlan(item: CompanySubscriptionRecord) {
    setChangeTarget(item);
    setChangeForm({
      planSlug: item.planSlug || assignablePlans[0]?.slug || "growth",
      billingCycle: item.billingCycle,
    });
  }

  function replaceSubscription(updated: ApiCompanySubscription) {
    const mapped = mapSubscription(updated);
    setSubscriptions((prev) =>
      prev.map((item) => (item.companyId === mapped.companyId ? mapped : item)),
    );
  }

  async function savePlanChange(event: FormEvent) {
    event.preventDefault();
    if (!changeTarget) return;
    if (!changeForm.planSlug) {
      toast.error("Missing plan", "Select a subscription plan.");
      return;
    }

    setSaving(true);
    try {
      const updated = await updateCompanySubscription(changeTarget.companyId, {
        subscriptionPlan: changeForm.planSlug,
        billingCycle: changeForm.billingCycle,
        subscriptionAutoRenew: true,
        ...(changeTarget.status === "Cancelled"
          ? { subscriptionStatus: "active" as const }
          : {}),
      });
      replaceSubscription(updated);
      const selected = assignablePlans.find(
        (item) => item.slug === changeForm.planSlug,
      );
      toast.success(
        "Plan updated",
        `${changeTarget.companyName} → ${selected?.name ?? changeForm.planSlug}`,
      );
      setChangeTarget(null);
      const refreshed = await listCompanySubscriptions();
      setServerStats(refreshed.stats);
    } catch (error) {
      toast.error(
        "Update failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  function requestConfirm(
    item: CompanySubscriptionRecord,
    action: ConfirmAction,
  ) {
    setConfirmTarget(item);
    setConfirmAction(action);
  }

  async function applyConfirm() {
    if (!confirmTarget || !confirmAction) return;

    setConfirming(true);
    try {
      let updated: ApiCompanySubscription;
      if (confirmAction === "cancel") {
        updated = await cancelCompanySubscription(confirmTarget.companyId);
        toast.success("Subscription cancelled", confirmTarget.companyName);
      } else if (confirmAction === "reactivate") {
        updated = await reactivateCompanySubscription(confirmTarget.companyId);
        toast.success("Subscription reactivated", confirmTarget.companyName);
      } else {
        updated = await markCompanySubscriptionPaid(confirmTarget.companyId);
        toast.success("Marked as paid", confirmTarget.companyName);
      }
      replaceSubscription(updated);
      const refreshed = await listCompanySubscriptions();
      setServerStats(refreshed.stats);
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

  const selectedChangePlan = assignablePlans.find(
    (item) => item.slug === changeForm.planSlug,
  );

  return (
    <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
          Company Subscriptions
        </h1>
        <p className="mt-1.5 text-sm text-muted sm:text-base">
          Monitor which companies are on which Workvale plans, renewals, and
          billing health.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active Subscriptions"
          value={stats.active}
          hint={`${stats.total} total companies`}
        />
        <StatCard
          label="On Trial"
          value={stats.trial}
          hint="Awaiting conversion"
          hintTone="info"
        />
        <StatCard
          label="Past Due"
          value={stats.pastDue}
          hint="Needs payment follow-up"
          hintTone="warning"
        />
        <StatCard
          label="Est. MRR"
          valueLabel={formatPlanPrice(stats.mrr)}
          hint="Active + trial monthly equivalent"
          hintTone="success"
        />
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold text-navy">
            Subscription Directory
          </h2>
          <p className="mt-1 text-sm text-muted">
            Search, filter, and manage company plan assignments.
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
                placeholder="Search by company, email or plan..."
                className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
              />
            </label>

            <div className="flex min-w-0 flex-wrap items-center gap-2 xl:justify-end">
              {subscriptionQuickTabs.map((tab) => (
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

          <div className="grid gap-3 sm:grid-cols-3">
            <CustomSelect
              label="Plan"
              value={plan}
              onChange={setPlan}
              options={[
                { value: "all", label: "All plans" },
                ...catalogPlans.map((item) => ({
                  value: item.slug,
                  label: item.name,
                })),
              ]}
            />
            <CustomSelect
              label="Status"
              value={status}
              onChange={(value) =>
                setStatus(value as SubscriptionStatus | "all")
              }
              options={[
                { value: "all", label: "All statuses" },
                ...statusFilterOptions.map((item) => ({
                  value: item,
                  label: item,
                })),
              ]}
            />
            <CustomSelect
              label="Billing cycle"
              value={billingCycle}
              onChange={(value) =>
                setBillingCycle(value as BillingCycle | "all")
              }
              options={[
                { value: "all", label: "All cycles" },
                { value: "Monthly", label: "Monthly" },
                { value: "Annually", label: "Annually" },
              ]}
            />
          </div>
        </div>

        {loading ? (
          <div className="px-6 py-16 text-center text-sm text-muted">
            Loading company subscriptions…
          </div>
        ) : subscriptions.length === 0 ? (
          <EmptyState
            title="No company subscriptions yet."
            description="Assign a plan when creating or editing a company to see it here."
            actionLabel="Go to Companies"
            onAction={() => router.push("/companies")}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No subscriptions match."
            description="Try another company name or clear your filters."
            actionLabel="Clear filters"
            onAction={clearFilters}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-border bg-surface/70 text-xs tracking-wide text-muted uppercase">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Company</th>
                    <th className="px-5 py-3 font-semibold">Plan</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold">Billing</th>
                    <th className="px-5 py-3 font-semibold">Seats</th>
                    <th className="px-5 py-3 font-semibold">Renews</th>
                    <th className="px-5 py-3 font-semibold">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((item) => (
                    <tr
                      key={item.id}
                      className="border-b border-border last:border-b-0"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
                            style={{ backgroundColor: item.companyAccent }}
                          >
                            {item.companyInitials}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-navy">
                              {item.companyName}
                            </p>
                            <p className="truncate text-xs text-muted">
                              {item.companyEmail}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <PlanPill plan={item.plan} accent={item.planAccent} />
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <StatusPill status={item.status} />
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <p className="font-semibold text-navy">
                          {formatSubscriptionAmount(
                            item.amount,
                            item.billingCycle,
                          )}
                        </p>
                        <p className="text-xs text-muted">
                          {item.billingCycle}
                          {item.autoRenew ? " · Auto-renew" : " · Manual"}
                        </p>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <p className="font-semibold text-navy">
                          {item.seatsUsed.toLocaleString()}
                          {item.seatsAllowance > 0
                            ? ` / ${item.seatsAllowance.toLocaleString()}`
                            : " / Custom"}
                        </p>
                        <p className="text-xs text-muted">Employees used</p>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <p className="font-semibold text-navy">{item.renewsAt}</p>
                        <p className="text-xs text-muted">
                          Started {item.startedAt}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <RowActionsMenu
                          aria-label={`Actions for ${item.companyName}`}
                          items={[
                            {
                              label: "View Company",
                              onClick: () => openCompany(item.companyId),
                            },
                            {
                              label: "Change Plan",
                              onClick: () => openChangePlan(item),
                            },
                            ...(item.status === "Past due"
                              ? [
                                  {
                                    label: "Mark as Paid",
                                    onClick: () =>
                                      requestConfirm(item, "mark_paid"),
                                  },
                                ]
                              : []),
                            ...(item.status === "Cancelled"
                              ? [
                                  {
                                    label: "Reactivate",
                                    onClick: () =>
                                      requestConfirm(item, "reactivate"),
                                  },
                                ]
                              : [
                                  {
                                    label: "Cancel Subscription",
                                    tone: "danger" as const,
                                    separatorBefore: true,
                                    onClick: () =>
                                      requestConfirm(item, "cancel"),
                                  },
                                ]),
                          ]}
                        />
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
              itemLabel="subscriptions"
              onPageChange={setPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
            />
          </>
        )}
      </section>

      {changeTarget ? (
        <Modal title="Change Plan" onClose={() => !saving && setChangeTarget(null)}>
          <form onSubmit={(event) => void savePlanChange(event)} className="space-y-4">
            <div className="rounded-xl border border-border bg-surface px-4 py-3">
              <p className="text-sm font-semibold text-navy">
                {changeTarget.companyName}
              </p>
              <p className="mt-0.5 text-xs text-muted">
                Current: {changeTarget.plan} · {changeTarget.billingCycle} ·{" "}
                {formatSubscriptionAmount(
                  changeTarget.amount,
                  changeTarget.billingCycle,
                )}
              </p>
            </div>

            <CustomSelect
              label="New plan"
              value={changeForm.planSlug}
              onChange={(value) =>
                setChangeForm((prev) => ({
                  ...prev,
                  planSlug: value,
                }))
              }
              options={assignablePlans.map((item) => ({
                value: item.slug,
                label: item.name,
              }))}
              placeholder="Select plan"
            />

            <FieldSelect
              label="Billing cycle"
              required
              value={changeForm.billingCycle}
              onChange={(value) =>
                setChangeForm((prev) => ({
                  ...prev,
                  billingCycle: value as BillingCycle,
                }))
              }
              options={["Monthly", "Annually"]}
            />

            <div className="rounded-xl border border-border px-4 py-3 text-sm text-muted">
              New amount:{" "}
              <span className="font-semibold text-navy">
                {formatSubscriptionAmount(
                  priceForCatalog(
                    selectedChangePlan,
                    changeForm.billingCycle,
                  ),
                  changeForm.billingCycle,
                )}
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setChangeTarget(null)}
                disabled={saving}
                className="rounded-xl border border-border px-4 py-2 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || assignablePlans.length === 0}
                className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
              >
                {saving ? "Saving…" : "Save Plan"}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {confirmAction && confirmTarget ? (
        <ConfirmModal
          action={confirmAction}
          companyName={confirmTarget.companyName}
          confirming={confirming}
          onCancel={() => {
            if (confirming) return;
            setConfirmAction(null);
            setConfirmTarget(null);
          }}
          onConfirm={() => void applyConfirm()}
        />
      ) : null}
    </div>
  );
}

function StatCard({
  label,
  value,
  valueLabel,
  hint,
  hintTone = "muted",
}: {
  label: string;
  value?: number;
  valueLabel?: string;
  hint: string;
  hintTone?: "muted" | "success" | "warning" | "info";
}) {
  const hintClass =
    hintTone === "success"
      ? "text-primary"
      : hintTone === "warning"
        ? "text-warning"
        : hintTone === "info"
          ? "text-[#1769ad]"
          : "text-muted";

  return (
    <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight text-navy">
        {valueLabel ?? value?.toLocaleString()}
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
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <div className="px-6 py-16 text-center">
      <h3 className="text-lg font-semibold text-navy">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted">{description}</p>
      <button
        type="button"
        onClick={onAction}
        className="mt-5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
      >
        {actionLabel}
      </button>
    </div>
  );
}

function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-navy/40 animate-fade-in"
        aria-label="Close"
        onClick={onClose}
      />
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-white p-6 shadow-[0_20px_50px_rgba(5,28,61,0.2)] animate-soft-scale">
        <h3 className="text-lg font-semibold text-navy">{title}</h3>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

function ConfirmModal({
  action,
  companyName,
  confirming,
  onCancel,
  onConfirm,
}: {
  action: Exclude<ConfirmAction, null>;
  companyName: string;
  confirming: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const copy = {
    cancel: {
      title: "Cancel subscription?",
      body: `Cancel the Workvale subscription for “${companyName}”. Auto-renew will be turned off.`,
      confirm: "Cancel Subscription",
      danger: true,
    },
    reactivate: {
      title: "Reactivate subscription?",
      body: `Restore billing for “${companyName}” and mark the subscription as active.`,
      confirm: "Reactivate",
      danger: false,
    },
    mark_paid: {
      title: "Mark as paid?",
      body: `Clear the past-due status for “${companyName}” and mark the latest invoice as paid.`,
      confirm: "Mark as Paid",
      danger: false,
    },
  }[action];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-navy/40 animate-fade-in"
        aria-label="Cancel"
        onClick={onCancel}
      />
      <div className="relative w-full max-w-md rounded-2xl border border-border bg-white p-6 shadow-[0_20px_50px_rgba(5,28,61,0.2)] animate-soft-scale">
        <h3 className="text-lg font-semibold text-navy">{copy.title}</h3>
        <p className="mt-2 text-sm text-muted">{copy.body}</p>
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={confirming}
            className="rounded-xl border border-border px-4 py-2 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
          >
            Back
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={confirming}
            className={`rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 ${
              copy.danger
                ? "bg-danger hover:opacity-90"
                : "bg-primary hover:bg-primary-hover"
            }`}
          >
            {confirming ? "Working…" : copy.confirm}
          </button>
        </div>
      </div>
    </div>
  );
}
