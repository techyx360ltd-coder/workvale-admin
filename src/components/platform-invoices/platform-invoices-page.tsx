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
  createPlatformInvoice,
  downloadPlatformInvoicePdf,
  issuePlatformInvoice,
  listOrganisations,
  listPlatformInvoices,
  listSubscriptionPlans,
  markPlatformInvoicePaid,
  remindPlatformInvoice,
  voidPlatformInvoice,
  type ApiOrganisation,
  type ApiPlatformInvoice,
  type ApiPlatformInvoiceStats,
  type ApiPlatformInvoiceStatus,
  type ApiSubscriptionPlan,
} from "@/lib/api";
import type { BillingCycle } from "@/lib/demo-company-subscriptions";
import {
  formatInvoiceAmount,
  invoiceQuickTabs,
  invoiceStatusOptions,
  type InvoiceQuickTab,
  type InvoiceStatus,
  type PlatformInvoiceRecord,
} from "@/lib/demo-platform-invoices";
import {
  planAccentStyles,
  type PlanAccent,
} from "@/lib/demo-subscription-plans";
import { toast } from "@/lib/toast";

async function downloadInvoicePdfSafely(item: PlatformInvoiceRecord) {
  try {
    await downloadPlatformInvoicePdf(
      item.id,
      `Invoice-${item.invoiceNumber}.pdf`,
    );
  } catch (error) {
    toast.error(
      "Download failed",
      error instanceof Error ? error.message : "Please try again.",
    );
  }
}

type ConfirmAction = "mark_paid" | "void" | "send_reminder" | "issue" | null;

type CatalogOption = {
  slug: string;
  name: string;
  accent: PlanAccent;
  status: "active" | "inactive";
};

type CreateFormState = {
  organisationId: string;
  subscriptionPlan: string;
  billingCycle: BillingCycle;
  status: "draft" | "open" | "paid";
  amount: string;
  notes: string;
};

const emptyCreateForm: CreateFormState = {
  organisationId: "",
  subscriptionPlan: "",
  billingCycle: "Monthly",
  status: "draft",
  amount: "",
  notes: "",
};

const accentValues = new Set<PlanAccent>([
  "sky",
  "green",
  "teal",
  "navy",
  "amber",
  "rose",
]);

function mapAccent(value: string | null | undefined): PlanAccent {
  return accentValues.has(value as PlanAccent) ? (value as PlanAccent) : "sky";
}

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

function mapInvoiceStatus(status: ApiPlatformInvoiceStatus): InvoiceStatus {
  const labels: Record<ApiPlatformInvoiceStatus, InvoiceStatus> = {
    paid: "Paid",
    open: "Open",
    overdue: "Overdue",
    draft: "Draft",
    void: "Void",
  };
  return labels[status];
}

function mapBillingCycle(
  value: ApiPlatformInvoice["billingCycleNormalized"] | string | null,
): BillingCycle {
  return value === "Annually" ? "Annually" : "Monthly";
}

function mapInvoice(item: ApiPlatformInvoice): PlatformInvoiceRecord {
  return {
    id: item.id,
    invoiceNumber: item.invoiceNumber,
    companyId: item.organisationId,
    companyName: item.organisationName ?? "Unknown company",
    companyEmail: item.organisationEmail ?? "",
    companyInitials: item.organisationInitials ?? "CO",
    companyAccent:
      item.secondaryColour || item.primaryColour || "#051c3d",
    plan: item.planName || item.subscriptionPlan || "Unassigned",
    planSlug: (item.subscriptionPlan || "").toLowerCase(),
    planAccent: mapAccent(item.planAccent),
    billingCycle: mapBillingCycle(
      item.billingCycleNormalized ?? item.billingCycle,
    ),
    amount: Number(item.amount) || 0,
    currency: "NGN",
    status: mapInvoiceStatus(item.status),
    issuedAt: formatDisplayDate(item.issuedAt),
    issuedAtIso: item.issuedAt,
    dueAt: formatDisplayDate(item.dueAt),
    dueAtIso: item.dueAt,
    paidAt: item.paidAt ? formatDisplayDate(item.paidAt) : null,
    periodLabel: item.periodLabel ?? "—",
    notes: item.notes,
  };
}

function mapCatalogPlan(plan: ApiSubscriptionPlan): CatalogOption {
  return {
    slug: plan.slug,
    name: plan.name,
    accent: mapAccent(plan.accent),
    status: plan.status,
  };
}

function StatusPill({ status }: { status: InvoiceStatus }) {
  const styles: Record<InvoiceStatus, string> = {
    Paid: "bg-[#e8f9ea] text-primary",
    Open: "bg-[#e8f4ff] text-[#1769ad]",
    Overdue: "bg-[#fff4e5] text-warning",
    Draft: "bg-surface text-muted",
    Void: "bg-[#fdecee] text-danger",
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
  accent?: string;
}) {
  const styles =
    planAccentStyles[mapAccent(accent)] ?? planAccentStyles.sky;
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles.badge}`}
    >
      {plan}
    </span>
  );
}

export function PlatformInvoicesPage() {
  const router = useRouter();
  const [invoices, setInvoices] = useState<PlatformInvoiceRecord[]>([]);
  const [serverStats, setServerStats] =
    useState<ApiPlatformInvoiceStats | null>(null);
  const [catalogPlans, setCatalogPlans] = useState<CatalogOption[]>([]);
  const [organisations, setOrganisations] = useState<ApiOrganisation[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [search, setSearch] = useState("");
  const [quickTab, setQuickTab] = useState<InvoiceQuickTab>("all");
  const [status, setStatus] = useState<InvoiceStatus | "all">("all");
  const [plan, setPlan] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [detailTarget, setDetailTarget] =
    useState<PlatformInvoiceRecord | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] =
    useState<CreateFormState>(emptyCreateForm);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [confirmTarget, setConfirmTarget] =
    useState<PlatformInvoiceRecord | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [invoicesResponse, plansResponse, orgsResponse] = await Promise.all([
        listPlatformInvoices(),
        listSubscriptionPlans(),
        listOrganisations(),
      ]);
      setInvoices(invoicesResponse.items.map(mapInvoice));
      setServerStats(invoicesResponse.stats);
      setCatalogPlans(plansResponse.map(mapCatalogPlan));
      setOrganisations(
        orgsResponse.filter((org) => org.status !== "draft"),
      );
    } catch (error) {
      toast.error(
        "Could not load invoices",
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
        paidCount: serverStats.paidCount,
        paidTotal: serverStats.paidTotal,
        openCount: serverStats.openCount,
        overdueCount: serverStats.overdueCount,
        outstanding: serverStats.outstanding,
      };
    }
    return {
      total: 0,
      paidCount: 0,
      paidTotal: 0,
      openCount: 0,
      overdueCount: 0,
      outstanding: 0,
    };
  }, [serverStats]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((item) => {
      if (quickTab === "paid" && item.status !== "Paid") return false;
      if (quickTab === "open" && item.status !== "Open") return false;
      if (quickTab === "overdue" && item.status !== "Overdue") return false;
      if (quickTab === "draft" && item.status !== "Draft") return false;
      if (quickTab === "void" && item.status !== "Void") return false;
      if (status !== "all" && item.status !== status) return false;
      if (plan !== "all" && item.planSlug !== plan) return false;
      if (!q) return true;
      return (
        item.invoiceNumber.toLowerCase().includes(q) ||
        item.companyName.toLowerCase().includes(q) ||
        item.companyEmail.toLowerCase().includes(q) ||
        item.periodLabel.toLowerCase().includes(q)
      );
    });
  }, [invoices, search, quickTab, status, plan]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    quickTab !== "all" ||
    status !== "all" ||
    plan !== "all";

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [search, quickTab, status, plan, pageSize]);

  function clearFilters() {
    setSearch("");
    setQuickTab("all");
    setStatus("all");
    setPlan("all");
    setPage(1);
  }

  function replaceInvoice(updated: ApiPlatformInvoice) {
    const mapped = mapInvoice(updated);
    setInvoices((prev) =>
      prev.map((item) => (item.id === mapped.id ? mapped : item)),
    );
    setDetailTarget((current) =>
      current?.id === mapped.id ? mapped : current,
    );
  }

  async function refreshStats() {
    const refreshed = await listPlatformInvoices();
    setServerStats(refreshed.stats);
    setInvoices(refreshed.items.map(mapInvoice));
  }

  function openCreate() {
    const firstOrg = organisations[0];
    const firstPlan =
      catalogPlans.find((item) => item.status === "active") ?? catalogPlans[0];
    setCreateForm({
      ...emptyCreateForm,
      organisationId: firstOrg?.id ?? "",
      subscriptionPlan: firstPlan?.slug ?? "",
    });
    setCreateOpen(true);
  }

  async function saveCreate(event: FormEvent) {
    event.preventDefault();
    if (!createForm.organisationId) {
      toast.error("Missing company", "Select a company for this invoice.");
      return;
    }

    const amount = createForm.amount.trim()
      ? Number(createForm.amount)
      : undefined;
    if (amount !== undefined && (!Number.isFinite(amount) || amount < 0)) {
      toast.error("Invalid amount", "Enter a valid invoice amount.");
      return;
    }

    setSaving(true);
    try {
      const created = await createPlatformInvoice({
        organisationId: createForm.organisationId,
        subscriptionPlan: createForm.subscriptionPlan || undefined,
        billingCycle: createForm.billingCycle,
        amount,
        status: createForm.status,
        notes: createForm.notes.trim() || undefined,
      });
      toast.success("Invoice created", created.invoiceNumber);
      setCreateOpen(false);
      await refreshStats();
    } catch (error) {
      toast.error(
        "Create failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  function requestConfirm(
    item: PlatformInvoiceRecord,
    action: ConfirmAction,
  ) {
    setConfirmTarget(item);
    setConfirmAction(action);
  }

  async function applyConfirm() {
    if (!confirmTarget || !confirmAction) return;

    setConfirming(true);
    try {
      if (confirmAction === "mark_paid") {
        const updated = await markPlatformInvoicePaid(confirmTarget.id);
        replaceInvoice(updated);
        toast.success("Invoice marked paid", confirmTarget.invoiceNumber);
      } else if (confirmAction === "void") {
        const updated = await voidPlatformInvoice(confirmTarget.id);
        replaceInvoice(updated);
        toast.success("Invoice voided", confirmTarget.invoiceNumber);
      } else if (confirmAction === "issue") {
        const updated = await issuePlatformInvoice(confirmTarget.id);
        replaceInvoice(updated);
        toast.success("Invoice issued", confirmTarget.invoiceNumber);
      } else if (confirmAction === "send_reminder") {
        const updated = await remindPlatformInvoice(confirmTarget.id);
        replaceInvoice(updated);
        toast.success(
          "Reminder sent",
          updated.reminderEmail
            ? `Emailed ${updated.reminderEmail}`
            : confirmTarget.companyEmail,
        );
      }
      const refreshed = await listPlatformInvoices();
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

  return (
    <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-3xl">
          <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
            Platform Invoices
          </h1>
          <p className="mt-1.5 text-sm text-muted sm:text-base">
            Track Workvale billing invoices issued to companies for subscription
            periods.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="shrink-0 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          + Create Invoice
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Paid Revenue"
          valueLabel={formatInvoiceAmount(stats.paidTotal)}
          hint={`${stats.paidCount} paid invoices`}
          hintTone="success"
        />
        <StatCard
          label="Outstanding"
          valueLabel={formatInvoiceAmount(stats.outstanding)}
          hint={`${stats.openCount} open invoices`}
          hintTone="info"
        />
        <StatCard
          label="Overdue"
          value={stats.overdueCount}
          hint="Need collection follow-up"
          hintTone="warning"
        />
        <StatCard
          label="Total Invoices"
          value={stats.total}
          hint="Across all statuses"
        />
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold text-navy">Invoice Ledger</h2>
          <p className="mt-1 text-sm text-muted">
            Search, filter, and manage platform billing documents.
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
                placeholder="Search by invoice #, company or period..."
                className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
              />
            </label>

            <div className="flex min-w-0 flex-wrap items-center gap-2 xl:justify-end">
              {invoiceQuickTabs.map((tab) => (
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

          <div className="grid gap-3 sm:grid-cols-2">
            <CustomSelect
              label="Status"
              value={status}
              onChange={(value) => setStatus(value as InvoiceStatus | "all")}
              options={[
                { value: "all", label: "All statuses" },
                ...invoiceStatusOptions.map((item) => ({
                  value: item,
                  label: item,
                })),
              ]}
            />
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
          </div>
        </div>

        {loading ? (
          <div className="px-6 py-16 text-center text-sm text-muted">
            Loading platform invoices…
          </div>
        ) : invoices.length === 0 ? (
          <EmptyState
            title="No invoices yet."
            description="Create an invoice for a company subscription period to start the ledger."
            actionLabel="Create Invoice"
            onAction={openCreate}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No invoices match."
            description="Try another invoice number or clear your filters."
            actionLabel="Clear filters"
            onAction={clearFilters}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-border bg-surface/70 text-xs tracking-wide text-muted uppercase">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Invoice</th>
                    <th className="px-5 py-3 font-semibold">Company</th>
                    <th className="px-5 py-3 font-semibold">Plan</th>
                    <th className="px-5 py-3 font-semibold">Amount</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold">Dates</th>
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
                      <td className="px-5 py-4 whitespace-nowrap">
                        <p className="font-semibold text-navy">
                          {item.invoiceNumber}
                        </p>
                        <p className="text-xs text-muted">{item.periodLabel}</p>
                      </td>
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
                        <p className="font-semibold text-navy">
                          {formatInvoiceAmount(item.amount)}
                        </p>
                        <p className="text-xs text-muted">{item.billingCycle}</p>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <StatusPill status={item.status} />
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <p className="font-semibold text-navy">
                          Due {item.dueAt}
                        </p>
                        <p className="text-xs text-muted">
                          Issued {item.issuedAt}
                          {item.paidAt ? ` · Paid ${item.paidAt}` : ""}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <RowActionsMenu
                          aria-label={`Actions for ${item.invoiceNumber}`}
                          items={[
                            {
                              label: "View Invoice",
                              onClick: () => setDetailTarget(item),
                            },
                            {
                              label: "Download PDF",
                              onClick: () =>
                                void downloadInvoicePdfSafely(item),
                            },
                            {
                              label: "View Company",
                              onClick: () =>
                                router.push(`/companies/${item.companyId}`),
                            },
                            ...(item.status === "Draft"
                              ? [
                                  {
                                    label: "Issue Invoice",
                                    onClick: () =>
                                      requestConfirm(item, "issue"),
                                  },
                                ]
                              : []),
                            ...(item.status === "Open" ||
                            item.status === "Overdue"
                              ? [
                                  {
                                    label: "Send Reminder",
                                    onClick: () =>
                                      requestConfirm(item, "send_reminder"),
                                  },
                                  {
                                    label: "Mark as Paid",
                                    onClick: () =>
                                      requestConfirm(item, "mark_paid"),
                                  },
                                ]
                              : []),
                            ...(item.status !== "Paid" &&
                            item.status !== "Void"
                              ? [
                                  {
                                    label: "Void Invoice",
                                    tone: "danger" as const,
                                    separatorBefore: true,
                                    onClick: () =>
                                      requestConfirm(item, "void"),
                                  },
                                ]
                              : []),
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
              itemLabel="invoices"
              onPageChange={setPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
            />
          </>
        )}
      </section>

      {createOpen ? (
        <Modal
          title="Create Invoice"
          onClose={() => !saving && setCreateOpen(false)}
        >
          <form
            onSubmit={(event) => void saveCreate(event)}
            className="space-y-4"
          >
            <CustomSelect
              label="Company"
              value={createForm.organisationId}
              onChange={(value) =>
                setCreateForm((prev) => ({ ...prev, organisationId: value }))
              }
              options={organisations.map((org) => ({
                value: org.id,
                label: org.name,
              }))}
              placeholder="Select company"
            />
            <CustomSelect
              label="Plan"
              value={createForm.subscriptionPlan}
              onChange={(value) =>
                setCreateForm((prev) => ({
                  ...prev,
                  subscriptionPlan: value,
                }))
              }
              options={[
                { value: "", label: "Use company plan" },
                ...catalogPlans
                  .filter((item) => item.status === "active")
                  .map((item) => ({
                    value: item.slug,
                    label: item.name,
                  })),
              ]}
            />
            <FieldSelect
              label="Billing cycle"
              value={createForm.billingCycle}
              onChange={(value) =>
                setCreateForm((prev) => ({
                  ...prev,
                  billingCycle: value as BillingCycle,
                }))
              }
              options={["Monthly", "Annually"]}
            />
            <CustomSelect
              label="Initial status"
              value={createForm.status}
              onChange={(value) =>
                setCreateForm((prev) => ({
                  ...prev,
                  status: value as CreateFormState["status"],
                }))
              }
              options={[
                { value: "draft", label: "Draft" },
                { value: "open", label: "Open" },
                { value: "paid", label: "Paid" },
              ]}
            />
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-navy">
                Amount (NGN)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={createForm.amount}
                onChange={(event) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    amount: event.target.value,
                  }))
                }
                placeholder="Leave blank to use plan price"
                className="h-11 w-full rounded-xl border border-border bg-white px-3 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-navy">
                Notes
              </label>
              <textarea
                rows={3}
                value={createForm.notes}
                onChange={(event) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    notes: event.target.value,
                  }))
                }
                placeholder="Optional billing notes"
                className="w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                disabled={saving}
                className="rounded-xl border border-border px-4 py-2 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || organisations.length === 0}
                className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
              >
                {saving ? "Creating…" : "Create Invoice"}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {detailTarget ? (
        <Modal
          title={detailTarget.invoiceNumber}
          onClose={() => setDetailTarget(null)}
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-navy">
                  {detailTarget.companyName}
                </p>
                <p className="text-xs text-muted">{detailTarget.companyEmail}</p>
              </div>
              <StatusPill status={detailTarget.status} />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <DetailRow label="Plan" value={`${detailTarget.plan} Plan`} />
              <DetailRow
                label="Billing cycle"
                value={detailTarget.billingCycle}
              />
              <DetailRow
                label="Amount"
                value={formatInvoiceAmount(detailTarget.amount)}
              />
              <DetailRow label="Period" value={detailTarget.periodLabel} />
              <DetailRow label="Issued" value={detailTarget.issuedAt} />
              <DetailRow label="Due" value={detailTarget.dueAt} />
              <DetailRow
                label="Paid"
                value={detailTarget.paidAt ?? "—"}
              />
              <DetailRow label="Currency" value={detailTarget.currency} />
            </div>

            {detailTarget.notes ? (
              <div className="rounded-xl border border-border bg-surface px-4 py-3 text-sm text-muted">
                {detailTarget.notes}
              </div>
            ) : null}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setDetailTarget(null)}
                className="rounded-xl border border-border px-4 py-2 text-sm font-semibold text-navy hover:bg-surface"
              >
                Close
              </button>
            </div>
          </div>
        </Modal>
      ) : null}

      {confirmAction && confirmTarget ? (
        <ConfirmModal
          action={confirmAction}
          invoiceNumber={confirmTarget.invoiceNumber}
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

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface px-4 py-3">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 text-sm font-semibold text-navy">{value}</p>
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
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-white p-6 shadow-[0_20px_50px_rgba(5,28,61,0.2)] animate-soft-scale">
        <h3 className="text-lg font-semibold text-navy">{title}</h3>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

function ConfirmModal({
  action,
  invoiceNumber,
  companyName,
  confirming,
  onCancel,
  onConfirm,
}: {
  action: Exclude<ConfirmAction, null>;
  invoiceNumber: string;
  companyName: string;
  confirming: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const copy = {
    mark_paid: {
      title: "Mark invoice as paid?",
      body: `Record payment for ${invoiceNumber} (${companyName}).`,
      confirm: "Mark as Paid",
      danger: false,
    },
    void: {
      title: "Void invoice?",
      body: `Void ${invoiceNumber}. This invoice will no longer be collectible.`,
      confirm: "Void Invoice",
      danger: true,
    },
    send_reminder: {
      title: "Send payment reminder?",
      body: `Email a payment reminder for ${invoiceNumber} to ${companyName}.`,
      confirm: "Send Reminder",
      danger: false,
    },
    issue: {
      title: "Issue invoice?",
      body: `Move ${invoiceNumber} from draft to open and make it billable.`,
      confirm: "Issue Invoice",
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
