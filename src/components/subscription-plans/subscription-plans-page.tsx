"use client";

import {
  FormEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import {
  FieldInput,
  FieldSelect,
  FieldTextarea,
} from "@/components/companies/form-fields";
import { CustomSelect } from "@/components/ui/custom-select";
import { RowActionsMenu } from "@/components/ui/row-actions-menu";
import { TablePagination } from "@/components/ui/table-pagination";
import {
  activateSubscriptionPlan,
  createSubscriptionPlan,
  deactivateSubscriptionPlan,
  deleteSubscriptionPlan,
  getSubscriptionModuleCatalog,
  listSubscriptionPlans,
  updateSubscriptionPlan,
  type ApiPlanModuleOption,
  type ApiSubscriptionPlan,
  type ApiSubscriptionPlanAccent,
} from "@/lib/api";
import {
  formatPlanPrice,
  planAccentStyles,
  planQuickTabs,
  type PlanAccent,
  type PlanQuickTab,
  type PlanStatus,
  type SubscriptionPlanRecord,
} from "@/lib/demo-subscription-plans";
import { toast } from "@/lib/toast";

type ConfirmAction = "deactivate" | "activate" | "delete" | null;

type PlanFormState = {
  name: string;
  tagline: string;
  description: string;
  monthlyPrice: string;
  annualPrice: string;
  employeeAllowance: string;
  trialDays: string;
  maxApiKeys: string;
  maxWebhooks: string;
  featuresText: string;
  modules: string[];
  status: PlanStatus;
  isPopular: boolean;
};

const emptyForm: PlanFormState = {
  name: "",
  tagline: "",
  description: "",
  monthlyPrice: "",
  annualPrice: "",
  employeeAllowance: "",
  trialDays: "14",
  maxApiKeys: "0",
  maxWebhooks: "0",
  featuresText: "",
  modules: [],
  status: "Active",
  isPopular: false,
};

const accentValues = new Set<PlanAccent>([
  "sky",
  "green",
  "teal",
  "navy",
  "amber",
  "rose",
]);

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function formatUpdatedAt(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function mapAccent(value: ApiSubscriptionPlanAccent | string): PlanAccent {
  return accentValues.has(value as PlanAccent) ? (value as PlanAccent) : "sky";
}

function mapPlan(plan: ApiSubscriptionPlan): SubscriptionPlanRecord {
  return {
    id: plan.id,
    name: plan.name,
    slug: plan.slug,
    tagline: plan.tagline?.trim() || "Platform subscription plan",
    description: plan.description?.trim() || "No description provided.",
    monthlyPrice: Number(plan.monthlyPrice) || 0,
    annualPrice: Number(plan.annualPrice) || 0,
    currency: "NGN",
    employeeAllowance: plan.employeeAllowance,
    trialDays: plan.trialDays,
    features: plan.features?.length ? plan.features : ["Core platform access"],
    modules: plan.modules ? [...plan.modules] : [],
    maxApiKeys: plan.maxApiKeys ?? plan.limits?.maxApiKeys ?? 0,
    maxWebhooks: plan.maxWebhooks ?? plan.limits?.maxWebhooks ?? 0,
    status: plan.status === "active" ? "Active" : "Inactive",
    isPopular: plan.isPopular,
    accent: mapAccent(plan.accent),
    companiesCount: plan.companiesCount,
    sortOrder: plan.sortOrder,
    updatedAt: formatUpdatedAt(plan.updatedAt),
  };
}

function StatusPill({ status }: { status: PlanStatus }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        status === "Active"
          ? "bg-[#e8f9ea] text-primary"
          : "bg-surface text-muted"
      }`}
    >
      {status}
    </span>
  );
}

function parseFeatures(value: string) {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function parseOptionalNumber(value: string) {
  if (!value.trim()) return 0;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function SubscriptionPlansPage() {
  const [plans, setPlans] = useState<SubscriptionPlanRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [search, setSearch] = useState("");
  const [quickTab, setQuickTab] = useState<PlanQuickTab>("all");
  const [status, setStatus] = useState<PlanStatus | "all">("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<SubscriptionPlanRecord | null>(null);
  const [form, setForm] = useState<PlanFormState>(emptyForm);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [confirmTarget, setConfirmTarget] =
    useState<SubscriptionPlanRecord | null>(null);
  const [planGatedModules, setPlanGatedModules] = useState<
    ApiPlanModuleOption[]
  >([]);
  const [alwaysOnModules, setAlwaysOnModules] = useState<
    ApiPlanModuleOption[]
  >([]);

  const loadPlans = useCallback(async () => {
    setLoading(true);
    try {
      const [data, catalog] = await Promise.all([
        listSubscriptionPlans(),
        getSubscriptionModuleCatalog(),
      ]);
      setPlans(data.map(mapPlan));
      setPlanGatedModules(catalog.planGated);
      setAlwaysOnModules(catalog.alwaysOn);
    } catch (error) {
      toast.error(
        "Could not load plans",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPlans();
  }, [loadPlans]);

  const moduleLabel = useCallback(
    (id: string) =>
      planGatedModules.find((module) => module.id === id)?.label ?? id,
    [planGatedModules],
  );

  const stats = useMemo(() => {
    const active = plans.filter((plan) => plan.status === "Active").length;
    const inactive = plans.filter((plan) => plan.status === "Inactive").length;
    const subscribed = plans.reduce(
      (sum, plan) => sum + plan.companiesCount,
      0,
    );
    return { total: plans.length, active, inactive, subscribed };
  }, [plans]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return plans
      .filter((plan) => {
        if (quickTab === "active" && plan.status !== "Active") return false;
        if (quickTab === "inactive" && plan.status !== "Inactive") return false;
        if (status !== "all" && plan.status !== status) return false;
        if (!q) return true;
        return (
          plan.name.toLowerCase().includes(q) ||
          plan.slug.toLowerCase().includes(q) ||
          plan.tagline.toLowerCase().includes(q) ||
          plan.description.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [plans, search, quickTab, status]);

  const hasActiveFilters =
    Boolean(search.trim()) || status !== "all" || quickTab !== "all";

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [search, quickTab, status, pageSize]);

  function clearFilters() {
    setSearch("");
    setQuickTab("all");
    setStatus("all");
    setPage(1);
  }

  function openCreate() {
    setEditing(null);
    setForm({
      ...emptyForm,
      modules: [],
    });
    setEditorOpen(true);
  }

  function openEdit(plan: SubscriptionPlanRecord) {
    setEditing(plan);
    setForm({
      name: plan.name,
      tagline:
        plan.tagline === "Platform subscription plan" ? "" : plan.tagline,
      description:
        plan.description === "No description provided."
          ? ""
          : plan.description,
      monthlyPrice: plan.monthlyPrice > 0 ? String(plan.monthlyPrice) : "",
      annualPrice: plan.annualPrice > 0 ? String(plan.annualPrice) : "",
      employeeAllowance: String(plan.employeeAllowance),
      trialDays: String(plan.trialDays),
      maxApiKeys: String(plan.maxApiKeys ?? 0),
      maxWebhooks: String(plan.maxWebhooks ?? 0),
      featuresText: plan.features.join("\n"),
      modules: [...plan.modules],
      status: plan.status,
      isPopular: plan.isPopular,
    });
    setEditorOpen(true);
  }

  function toggleModule(moduleId: string) {
    setForm((prev) => {
      const exists = prev.modules.includes(moduleId);
      return {
        ...prev,
        modules: exists
          ? prev.modules.filter((item) => item !== moduleId)
          : [...prev.modules, moduleId],
      };
    });
  }

  async function savePlan(event: FormEvent) {
    event.preventDefault();
    if (!form.name.trim()) {
      toast.error("Missing details", "Plan name is required.");
      return;
    }

    const nextSlug = slugify(form.name);
    if (!nextSlug) {
      toast.error("Invalid name", "Plan name must produce a valid slug.");
      return;
    }

    const monthlyPrice = parseOptionalNumber(form.monthlyPrice);
    const annualPrice = parseOptionalNumber(form.annualPrice);
    const employeeAllowance = parseOptionalNumber(form.employeeAllowance);
    const trialDays = parseOptionalNumber(form.trialDays);
    const maxApiKeys = parseOptionalNumber(form.maxApiKeys) ?? 0;
    const maxWebhooks = parseOptionalNumber(form.maxWebhooks) ?? 0;
    const features = parseFeatures(form.featuresText);
    const apiStatus = form.status === "Active" ? "active" : "inactive";

    setSaving(true);
    try {
      if (editing) {
        const updated = await updateSubscriptionPlan(editing.id, {
          name: form.name.trim(),
          slug: nextSlug,
          tagline: form.tagline.trim() || undefined,
          description: form.description.trim() || undefined,
          monthlyPrice,
          annualPrice,
          employeeAllowance,
          trialDays,
          maxApiKeys,
          maxWebhooks,
          features:
            features.length > 0 ? features : ["Core platform access"],
          modules: form.modules,
          status: apiStatus,
          isPopular: form.isPopular,
        });
        setPlans((prev) =>
          prev.map((plan) =>
            plan.id === editing.id ? mapPlan(updated) : plan,
          ),
        );
        toast.success("Plan updated", updated.name);
      } else {
        const created = await createSubscriptionPlan({
          name: form.name.trim(),
          slug: nextSlug,
          tagline: form.tagline.trim() || undefined,
          description: form.description.trim() || undefined,
          monthlyPrice,
          annualPrice,
          employeeAllowance,
          trialDays,
          maxApiKeys,
          maxWebhooks,
          features:
            features.length > 0 ? features : ["Core platform access"],
          modules: form.modules,
          status: apiStatus,
          isPopular: form.isPopular,
        });
        setPlans((prev) => [...prev, mapPlan(created)]);
        toast.success("Plan created", created.name);
      }
      setEditorOpen(false);
    } catch (error) {
      toast.error(
        editing ? "Update failed" : "Create failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  function requestConfirm(
    plan: SubscriptionPlanRecord,
    action: ConfirmAction,
  ) {
    setConfirmTarget(plan);
    setConfirmAction(action);
  }

  async function applyConfirm() {
    if (!confirmTarget || !confirmAction) return;

    setConfirming(true);
    try {
      if (confirmAction === "delete") {
        await deleteSubscriptionPlan(confirmTarget.id);
        setPlans((prev) =>
          prev.filter((plan) => plan.id !== confirmTarget.id),
        );
        toast.success("Plan deleted", confirmTarget.name);
      } else if (confirmAction === "activate") {
        const updated = await activateSubscriptionPlan(confirmTarget.id);
        setPlans((prev) =>
          prev.map((plan) =>
            plan.id === confirmTarget.id ? mapPlan(updated) : plan,
          ),
        );
        toast.success("Plan activated", confirmTarget.name);
      } else {
        const updated = await deactivateSubscriptionPlan(confirmTarget.id);
        setPlans((prev) =>
          prev.map((plan) =>
            plan.id === confirmTarget.id ? mapPlan(updated) : plan,
          ),
        );
        toast.success("Plan deactivated", confirmTarget.name);
      }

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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-3xl">
          <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
            Subscription Plans
          </h1>
          <p className="mt-1.5 text-sm text-muted sm:text-base">
            Define and manage the Workvale plans companies can subscribe to on
            the platform.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="shrink-0 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          + Add Plan
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Plans"
          value={stats.total}
          hint="All catalog plans"
        />
        <StatCard
          label="Active Plans"
          value={stats.active}
          hint="Available for new subscriptions"
          hintTone="success"
        />
        <StatCard
          label="Inactive Plans"
          value={stats.inactive}
          hint="Hidden from new sign-ups"
        />
        <StatCard
          label="Companies Subscribed"
          value={stats.subscribed}
          hint="Across all plans"
        />
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold text-navy">Plan Catalog</h2>
          <p className="mt-1 text-sm text-muted">
            Pricing, allowances, and feature sets used during company
            onboarding and upgrades.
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
                placeholder="Search by plan name, slug or description..."
                className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
              />
            </label>

            <div className="flex min-w-0 flex-wrap items-center gap-2 xl:justify-end">
              {planQuickTabs.map((tab) => (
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

          <div className="max-w-xs">
            <CustomSelect
              label="Status"
              value={status}
              onChange={(value) => setStatus(value as PlanStatus | "all")}
              options={[
                { value: "all", label: "All statuses" },
                { value: "Active", label: "Active" },
                { value: "Inactive", label: "Inactive" },
              ]}
            />
          </div>
        </div>

        {loading ? (
          <div className="px-6 py-16 text-center text-sm text-muted">
            Loading subscription plans…
          </div>
        ) : plans.length === 0 ? (
          <EmptyState
            title="No subscription plans yet."
            description="Create plans so companies can be assigned a billing package during registration."
            actionLabel="Add Plan"
            onAction={openCreate}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No plans match your search."
            description="Try another name or clear your filters."
            actionLabel="Clear filters"
            onAction={clearFilters}
          />
        ) : (
          <>
            <div className="grid gap-4 px-5 py-5 md:grid-cols-2 xl:grid-cols-2">
              {paged.map((plan) => {
                const accent =
                  planAccentStyles[plan.accent] ?? planAccentStyles.sky;
                return (
                  <article
                    key={plan.id}
                    className={`overflow-hidden rounded-2xl border shadow-[0_10px_28px_rgba(5,28,61,0.06)] ${accent.border} ${accent.card}`}
                  >
                    <div className={`h-1.5 w-full ${accent.stripe}`} />
                    <div className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-lg font-semibold text-navy">
                              {plan.name}
                            </h3>
                            <StatusPill status={plan.status} />
                            {plan.isPopular ? (
                              <span
                                className={`rounded-full px-2.5 py-1 text-[11px] font-bold tracking-wide uppercase ${accent.badge}`}
                              >
                                Popular
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-1 text-sm text-muted">
                            {plan.tagline}
                          </p>
                        </div>
                        <RowActionsMenu
                          aria-label={`Actions for ${plan.name}`}
                          items={[
                            {
                              label: "Edit Plan",
                              onClick: () => openEdit(plan),
                            },
                            plan.status === "Active"
                              ? {
                                  label: "Deactivate",
                                  tone: "warning" as const,
                                  onClick: () =>
                                    requestConfirm(plan, "deactivate"),
                                }
                              : {
                                  label: "Activate",
                                  onClick: () =>
                                    requestConfirm(plan, "activate"),
                                },
                            {
                              label: "Delete",
                              tone: "danger" as const,
                              separatorBefore: true,
                              onClick: () => requestConfirm(plan, "delete"),
                            },
                          ]}
                        />
                      </div>

                      <div className="mt-4 flex flex-wrap items-end gap-x-4 gap-y-1">
                        <p
                          className={`text-3xl font-bold tracking-tight ${accent.price}`}
                        >
                          {formatPlanPrice(plan.monthlyPrice)}
                          {plan.monthlyPrice > 0 ? (
                            <span className="ml-1 text-sm font-medium text-muted">
                              /mo
                            </span>
                          ) : null}
                        </p>
                        {plan.annualPrice > 0 ? (
                          <p className="pb-1 text-sm text-muted">
                            or {formatPlanPrice(plan.annualPrice)} /yr
                          </p>
                        ) : null}
                      </div>

                      <p className="mt-3 text-sm text-muted">
                        {plan.description}
                      </p>

                      <div
                        className={`mt-4 grid grid-cols-3 gap-2 rounded-xl px-3 py-3 text-center ${accent.meta}`}
                      >
                        <MetaStat
                          label="Allowance"
                          value={
                            plan.employeeAllowance > 0
                              ? plan.employeeAllowance.toLocaleString()
                              : "Custom"
                          }
                        />
                        <MetaStat
                          label="Trial"
                          value={
                            plan.trialDays > 0
                              ? `${plan.trialDays}d`
                              : "None"
                          }
                        />
                        <MetaStat
                          label="Companies"
                          value={plan.companiesCount.toLocaleString()}
                        />
                      </div>

                      {plan.modules.length > 0 ? (
                        <p className="mt-4 text-xs text-muted">
                          <span className="font-semibold text-navy">
                            {plan.modules.length} modules
                          </span>
                          {": "}
                          {plan.modules
                            .slice(0, 4)
                            .map((id) => moduleLabel(id))
                            .join(", ")}
                          {plan.modules.length > 4
                            ? ` +${plan.modules.length - 4}`
                            : ""}
                        </p>
                      ) : (
                        <p className="mt-4 text-xs text-muted">
                          No plan-gated modules selected
                        </p>
                      )}

                      <ul className="mt-4 space-y-2">
                        {plan.features.slice(0, 5).map((feature) => (
                          <li
                            key={feature}
                            className="flex items-start gap-2 text-sm text-navy"
                          >
                            <span
                              className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${accent.dot}`}
                            />
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>

                      <p className="mt-4 text-xs text-muted">
                        Slug{" "}
                        <span className="font-semibold text-navy">
                          {plan.slug}
                        </span>
                        {" · "}
                        Updated {plan.updatedAt}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>

            <TablePagination
              page={currentPage}
              pageSize={pageSize}
              totalItems={filtered.length}
              itemLabel="plans"
              onPageChange={setPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
            />
          </>
        )}
      </section>

      {editorOpen ? (
        <Modal
          title={editing ? "Edit Plan" : "Add Plan"}
          onClose={() => setEditorOpen(false)}
        >
          <form onSubmit={savePlan} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FieldInput
                id="planName"
                label="Plan Name"
                required
                value={form.name}
                onChange={(value) => setForm((prev) => ({ ...prev, name: value }))}
                placeholder="e.g. Growth"
              />
              <FieldInput
                id="planTagline"
                label="Tagline"
                value={form.tagline}
                onChange={(value) =>
                  setForm((prev) => ({ ...prev, tagline: value }))
                }
                placeholder="Short positioning line"
              />
            </div>

            <FieldTextarea
              id="planDescription"
              label="Description"
              value={form.description}
              onChange={(value) =>
                setForm((prev) => ({ ...prev, description: value }))
              }
              placeholder="What this plan is best for"
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <FieldInput
                id="monthlyPrice"
                label="Monthly Price (NGN)"
                type="number"
                value={form.monthlyPrice}
                onChange={(value) =>
                  setForm((prev) => ({ ...prev, monthlyPrice: value }))
                }
                placeholder="Leave blank for custom pricing"
              />
              <FieldInput
                id="annualPrice"
                label="Annual Price (NGN)"
                type="number"
                value={form.annualPrice}
                onChange={(value) =>
                  setForm((prev) => ({ ...prev, annualPrice: value }))
                }
                placeholder="Leave blank for custom pricing"
              />
              <FieldInput
                id="employeeAllowance"
                label="Employee Allowance"
                type="number"
                value={form.employeeAllowance}
                onChange={(value) =>
                  setForm((prev) => ({ ...prev, employeeAllowance: value }))
                }
                placeholder="e.g. 250"
              />
              <FieldInput
                id="trialDays"
                label="Trial Days"
                type="number"
                value={form.trialDays}
                onChange={(value) =>
                  setForm((prev) => ({ ...prev, trialDays: value }))
                }
                placeholder="e.g. 14"
              />
              <FieldInput
                id="maxApiKeys"
                label="Max API keys (0 = unlimited)"
                type="number"
                value={form.maxApiKeys}
                onChange={(value) =>
                  setForm((prev) => ({ ...prev, maxApiKeys: value }))
                }
                placeholder="0"
              />
              <FieldInput
                id="maxWebhooks"
                label="Max webhooks (0 = unlimited)"
                type="number"
                value={form.maxWebhooks}
                onChange={(value) =>
                  setForm((prev) => ({ ...prev, maxWebhooks: value }))
                }
                placeholder="0"
              />
            </div>

            <FieldTextarea
              id="planFeatures"
              label="Marketing features"
              value={form.featuresText}
              onChange={(value) =>
                setForm((prev) => ({ ...prev, featuresText: value }))
              }
              placeholder={"One feature per line\nUp to 250 employees\nPriority support"}
            />

            <div className="rounded-xl border border-border bg-surface/40 p-4">
              <p className="text-sm font-semibold text-navy">
                Included modules
              </p>
              <p className="mt-1 text-xs text-muted">
                What companies on this plan can use. Free Trial is configured
                here like any other plan. Dashboard, administration, and
                communication stay available on every plan.
              </p>
              {alwaysOnModules.length > 0 ? (
                <p className="mt-2 text-xs text-muted">
                  Always on:{" "}
                  {alwaysOnModules.map((module) => module.label).join(", ")}
                </p>
              ) : null}
              <div className="mt-3 space-y-2">
                {planGatedModules.map((module) => {
                  const checked = form.modules.includes(module.id);
                  return (
                    <label
                      key={module.id}
                      className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-white px-3 py-2.5 hover:bg-surface/60"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleModule(module.id)}
                        className="mt-1 h-4 w-4 rounded border-border text-primary focus:ring-primary/30"
                      />
                      <span>
                        <span className="block text-sm font-semibold text-navy">
                          {module.label}
                        </span>
                        <span className="block text-xs text-muted">
                          {module.description}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FieldSelect
                label="Status"
                value={form.status}
                onChange={(value) =>
                  setForm((prev) => ({
                    ...prev,
                    status: value as PlanStatus,
                  }))
                }
                options={["Active", "Inactive"]}
              />
              <label className="flex items-end gap-3 rounded-xl border border-border bg-surface px-3 py-3">
                <input
                  type="checkbox"
                  checked={form.isPopular}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      isPopular: event.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
                />
                <span>
                  <span className="block text-sm font-semibold text-navy">
                    Mark as popular
                  </span>
                  <span className="text-xs text-muted">
                    Highlights this plan in the catalog.
                  </span>
                </span>
              </label>
            </div>

            <p className="text-xs text-muted">
              Slug preview:{" "}
              <span className="font-semibold text-navy">
                {slugify(form.name) || "plan-slug"}
              </span>
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                disabled={saving}
                className="rounded-xl border border-border px-4 py-2 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
              >
                {saving
                  ? editing
                    ? "Saving…"
                    : "Creating…"
                  : editing
                    ? "Save Changes"
                    : "Create Plan"}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {confirmAction && confirmTarget ? (
        <ConfirmModal
          action={confirmAction}
          planName={confirmTarget.name}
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
  hint,
  hintTone = "muted",
}: {
  label: string;
  value: number;
  hint: string;
  hintTone?: "muted" | "success";
}) {
  return (
    <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight text-navy">
        {value.toLocaleString()}
      </p>
      <p
        className={`mt-2 text-xs font-medium ${
          hintTone === "success" ? "text-primary" : "text-muted"
        }`}
      >
        {hint}
      </p>
    </article>
  );
}

function MetaStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] tracking-wide text-muted uppercase">{label}</p>
      <p className="mt-0.5 text-sm font-semibold text-navy">{value}</p>
    </div>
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
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-white p-6 shadow-[0_20px_50px_rgba(5,28,61,0.2)] animate-soft-scale">
        <h3 className="text-lg font-semibold text-navy">{title}</h3>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

function ConfirmModal({
  action,
  planName,
  confirming,
  onCancel,
  onConfirm,
}: {
  action: Exclude<ConfirmAction, null>;
  planName: string;
  confirming: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const copy = {
    activate: {
      title: "Activate plan?",
      body: `Make “${planName}” available for new company subscriptions.`,
      confirm: "Activate",
    },
    deactivate: {
      title: "Deactivate plan?",
      body: `Hide “${planName}” from new subscriptions. Existing companies keep their current plan.`,
      confirm: "Deactivate",
    },
    delete: {
      title: "Delete plan?",
      body: `Permanently remove “${planName}”. Prefer deactivation if companies already use it.`,
      confirm: "Delete",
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
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={confirming}
            className={`rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 ${
              action === "delete"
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
