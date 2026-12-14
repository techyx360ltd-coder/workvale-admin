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
import { CustomSelect } from "@/components/ui/custom-select";
import { RowActionsMenu } from "@/components/ui/row-actions-menu";
import { TablePagination } from "@/components/ui/table-pagination";
import {
  createPlatformPayment,
  listOrganisations,
  listPlatformInvoices,
  listPlatformPayments,
  markPlatformPaymentFailed,
  markPlatformPaymentSuccessful,
  refundPlatformPayment,
  retryPlatformPayment,
  type ApiOrganisation,
  type ApiPlatformInvoice,
  type ApiPlatformPayment,
  type ApiPlatformPaymentMethod,
  type ApiPlatformPaymentStats,
  type ApiPlatformPaymentStatus,
} from "@/lib/api";
import {
  formatPaymentAmount,
  paymentMethodOptions,
  paymentQuickTabs,
  paymentStatusOptions,
  type PaymentMethod,
  type PaymentQuickTab,
  type PaymentStatus,
  type PaymentTransactionRecord,
} from "@/lib/demo-payments-transactions";
import { toast } from "@/lib/toast";

type ConfirmAction =
  | "refund"
  | "retry"
  | "mark_successful"
  | "mark_failed"
  | null;

type CreateFormState = {
  organisationId: string;
  invoiceId: string;
  amount: string;
  method: ApiPlatformPaymentMethod;
  status: "pending" | "successful" | "failed";
  failureReason: string;
};

const emptyCreateForm: CreateFormState = {
  organisationId: "",
  invoiceId: "",
  amount: "",
  method: "bank_transfer",
  status: "pending",
  failureReason: "",
};

const methodToApi: Record<PaymentMethod, ApiPlatformPaymentMethod> = {
  Card: "card",
  "Bank Transfer": "bank_transfer",
  Paystack: "paystack",
  Flutterwave: "flutterwave",
};

const apiToMethod: Record<ApiPlatformPaymentMethod, PaymentMethod> = {
  card: "Card",
  bank_transfer: "Bank Transfer",
  paystack: "Paystack",
  flutterwave: "Flutterwave",
};

function mapStatus(status: ApiPlatformPaymentStatus): PaymentStatus {
  const labels: Record<ApiPlatformPaymentStatus, PaymentStatus> = {
    successful: "Successful",
    pending: "Pending",
    failed: "Failed",
    refunded: "Refunded",
  };
  return labels[status];
}

function formatDisplayDateTime(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDisplayDate(value: string | null | undefined) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function mapPayment(item: ApiPlatformPayment): PaymentTransactionRecord {
  return {
    id: item.id,
    reference: item.reference,
    companyId: item.organisationId,
    companyName: item.organisationName ?? "Unknown company",
    companyEmail: item.organisationEmail ?? "",
    companyInitials: item.organisationInitials ?? "CO",
    companyAccent:
      item.secondaryColour || item.primaryColour || "#051c3d",
    invoiceId: item.invoiceId,
    invoiceNumber: item.invoiceNumber,
    amount: Number(item.amount) || 0,
    currency: "NGN",
    status: mapStatus(item.status),
    method: apiToMethod[item.method] ?? "Bank Transfer",
    channel: item.channel,
    processedAt: formatDisplayDateTime(item.processedAt),
    processedAtIso:
      typeof item.processedAt === "string"
        ? item.processedAt
        : new Date(item.processedAt).toISOString(),
    failureReason: item.failureReason,
    refundedAt: formatDisplayDate(item.refundedAt),
  };
}

function StatusPill({ status }: { status: PaymentStatus }) {
  const styles: Record<PaymentStatus, string> = {
    Successful: "bg-[#e8f9ea] text-primary",
    Pending: "bg-[#fff4e5] text-warning",
    Failed: "bg-[#fdecee] text-danger",
    Refunded: "bg-surface text-muted",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function MethodPill({ method }: { method: PaymentMethod }) {
  return (
    <span className="inline-flex whitespace-nowrap rounded-full bg-[#e8f4ff] px-2.5 py-1 text-xs font-semibold text-[#1769ad]">
      {method}
    </span>
  );
}

export function PaymentsTransactionsPage() {
  const router = useRouter();
  const [transactions, setTransactions] = useState<PaymentTransactionRecord[]>(
    [],
  );
  const [serverStats, setServerStats] =
    useState<ApiPlatformPaymentStats | null>(null);
  const [organisations, setOrganisations] = useState<ApiOrganisation[]>([]);
  const [invoices, setInvoices] = useState<ApiPlatformInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [search, setSearch] = useState("");
  const [quickTab, setQuickTab] = useState<PaymentQuickTab>("all");
  const [status, setStatus] = useState<PaymentStatus | "all">("all");
  const [method, setMethod] = useState<PaymentMethod | "all">("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [detailTarget, setDetailTarget] =
    useState<PaymentTransactionRecord | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] =
    useState<CreateFormState>(emptyCreateForm);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [confirmTarget, setConfirmTarget] =
    useState<PaymentTransactionRecord | null>(null);
  const [failReason, setFailReason] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [paymentsResponse, orgsResponse, invoicesResponse] =
        await Promise.all([
          listPlatformPayments(),
          listOrganisations(),
          listPlatformInvoices(),
        ]);
      setTransactions(paymentsResponse.items.map(mapPayment));
      setServerStats(paymentsResponse.stats);
      setOrganisations(orgsResponse.filter((org) => org.status !== "draft"));
      setInvoices(invoicesResponse.items);
    } catch (error) {
      toast.error(
        "Could not load payments",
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
        volume: serverStats.successfulVolume,
        successfulCount: serverStats.successfulCount,
        pendingCount: serverStats.pendingCount,
        failedCount: serverStats.failedCount,
        refundedCount: serverStats.refundedCount,
        total: serverStats.total,
      };
    }
    return {
      volume: 0,
      successfulCount: 0,
      pendingCount: 0,
      failedCount: 0,
      refundedCount: 0,
      total: 0,
    };
  }, [serverStats]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((item) => {
      if (quickTab === "successful" && item.status !== "Successful") return false;
      if (quickTab === "pending" && item.status !== "Pending") return false;
      if (quickTab === "failed" && item.status !== "Failed") return false;
      if (quickTab === "refunded" && item.status !== "Refunded") return false;
      if (status !== "all" && item.status !== status) return false;
      if (method !== "all" && item.method !== method) return false;
      if (!q) return true;
      return (
        item.reference.toLowerCase().includes(q) ||
        item.companyName.toLowerCase().includes(q) ||
        item.companyEmail.toLowerCase().includes(q) ||
        (item.invoiceNumber?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [transactions, search, quickTab, status, method]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    quickTab !== "all" ||
    status !== "all" ||
    method !== "all";

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [search, quickTab, status, method, pageSize]);

  const invoicesForCreate = useMemo(() => {
    if (!createForm.organisationId) return [];
    return invoices.filter(
      (invoice) =>
        invoice.organisationId === createForm.organisationId &&
        invoice.status !== "void" &&
        invoice.status !== "paid",
    );
  }, [invoices, createForm.organisationId]);

  function clearFilters() {
    setSearch("");
    setQuickTab("all");
    setStatus("all");
    setMethod("all");
    setPage(1);
  }

  function replacePayment(updated: ApiPlatformPayment) {
    const mapped = mapPayment(updated);
    setTransactions((prev) =>
      prev.map((item) => (item.id === mapped.id ? mapped : item)),
    );
    setDetailTarget((current) =>
      current?.id === mapped.id ? mapped : current,
    );
  }

  async function refreshStats() {
    const refreshed = await listPlatformPayments();
    setServerStats(refreshed.stats);
    setTransactions(refreshed.items.map(mapPayment));
  }

  function openCreate() {
    const firstOrg = organisations[0];
    setCreateForm({
      ...emptyCreateForm,
      organisationId: firstOrg?.id ?? "",
    });
    setCreateOpen(true);
  }

  async function saveCreate(event: FormEvent) {
    event.preventDefault();
    if (!createForm.organisationId) {
      toast.error("Missing company", "Select a company for this payment.");
      return;
    }

    const amount = createForm.amount.trim()
      ? Number(createForm.amount)
      : undefined;
    if (
      !createForm.invoiceId &&
      (amount === undefined || !Number.isFinite(amount) || amount < 0)
    ) {
      toast.error(
        "Amount required",
        "Enter an amount when no invoice is linked.",
      );
      return;
    }
    if (createForm.status === "failed" && !createForm.failureReason.trim()) {
      toast.error(
        "Failure reason required",
        "Provide a reason when marking a payment as failed.",
      );
      return;
    }

    setSaving(true);
    try {
      const created = await createPlatformPayment({
        organisationId: createForm.organisationId,
        invoiceId: createForm.invoiceId || undefined,
        amount,
        method: createForm.method,
        status: createForm.status,
        failureReason:
          createForm.status === "failed"
            ? createForm.failureReason.trim()
            : undefined,
      });
      toast.success("Payment recorded", created.reference);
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
    item: PaymentTransactionRecord,
    action: ConfirmAction,
  ) {
    setConfirmTarget(item);
    setConfirmAction(action);
    setFailReason("");
  }

  async function applyConfirm() {
    if (!confirmTarget || !confirmAction) return;

    setConfirming(true);
    try {
      let updated: ApiPlatformPayment;
      if (confirmAction === "refund") {
        updated = await refundPlatformPayment(confirmTarget.id);
        toast.success("Refund processed", confirmTarget.reference);
      } else if (confirmAction === "retry") {
        updated = await retryPlatformPayment(confirmTarget.id);
        toast.success("Retry queued", confirmTarget.reference);
      } else if (confirmAction === "mark_successful") {
        updated = await markPlatformPaymentSuccessful(confirmTarget.id);
        toast.success("Marked successful", confirmTarget.reference);
      } else {
        updated = await markPlatformPaymentFailed(confirmTarget.id, {
          failureReason: failReason.trim() || "Marked failed by admin",
        });
        toast.success("Marked failed", confirmTarget.reference);
      }
      replacePayment(updated);
      const refreshed = await listPlatformPayments();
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
            Payments & Transactions
          </h1>
          <p className="mt-1.5 text-sm text-muted sm:text-base">
            Monitor platform payment attempts, settlements, failures, and refunds
            across companies.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="shrink-0 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          + Record Payment
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Successful Volume"
          valueLabel={formatPaymentAmount(stats.volume)}
          hint={`${stats.successfulCount} successful payments`}
          hintTone="success"
        />
        <StatCard
          label="Pending"
          value={stats.pendingCount}
          hint="Awaiting confirmation"
          hintTone="warning"
        />
        <StatCard
          label="Failed"
          value={stats.failedCount}
          hint="Needs follow-up"
          hintTone="danger"
        />
        <StatCard
          label="Refunded"
          value={stats.refundedCount}
          hint={`${stats.total} total transactions`}
        />
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold text-navy">
            Transaction History
          </h2>
          <p className="mt-1 text-sm text-muted">
            Search and manage payment activity linked to platform invoices.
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
                placeholder="Search by reference, company or invoice..."
                className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
              />
            </label>

            <div className="flex min-w-0 flex-wrap items-center gap-2 xl:justify-end">
              {paymentQuickTabs.map((tab) => (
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
              onChange={(value) => setStatus(value as PaymentStatus | "all")}
              options={[
                { value: "all", label: "All statuses" },
                ...paymentStatusOptions.map((item) => ({
                  value: item,
                  label: item,
                })),
              ]}
            />
            <CustomSelect
              label="Method"
              value={method}
              onChange={(value) => setMethod(value as PaymentMethod | "all")}
              options={[
                { value: "all", label: "All methods" },
                ...paymentMethodOptions.map((item) => ({
                  value: item,
                  label: item,
                })),
              ]}
            />
          </div>
        </div>

        {loading ? (
          <div className="px-6 py-16 text-center text-sm text-muted">
            Loading payments…
          </div>
        ) : transactions.length === 0 ? (
          <EmptyState
            title="No payments yet."
            description="Record a payment or mark an invoice as paid to populate the ledger."
            actionLabel="Record Payment"
            onAction={openCreate}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No transactions match."
            description="Try another reference or clear your filters."
            actionLabel="Clear filters"
            onAction={clearFilters}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-border bg-surface/70 text-xs tracking-wide text-muted uppercase">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Reference</th>
                    <th className="px-5 py-3 font-semibold">Company</th>
                    <th className="px-5 py-3 font-semibold">Amount</th>
                    <th className="px-5 py-3 font-semibold">Method</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold">Processed</th>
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
                          {item.reference}
                        </p>
                        <p className="text-xs text-muted">
                          {item.invoiceNumber ?? "No linked invoice"}
                        </p>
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
                        <p className="font-semibold text-navy">
                          {formatPaymentAmount(item.amount)}
                        </p>
                        <p className="text-xs text-muted">{item.currency}</p>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <MethodPill method={item.method} />
                        <p className="mt-1 text-xs text-muted capitalize">
                          {item.channel.replaceAll("_", " ")}
                        </p>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <StatusPill status={item.status} />
                        {item.failureReason ? (
                          <p className="mt-1 max-w-[12rem] truncate text-xs text-danger">
                            {item.failureReason}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <p className="font-semibold text-navy">
                          {item.processedAt}
                        </p>
                        {item.refundedAt ? (
                          <p className="text-xs text-muted">
                            Refunded {item.refundedAt}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <RowActionsMenu
                          aria-label={`Actions for ${item.reference}`}
                          items={[
                            {
                              label: "View Transaction",
                              onClick: () => setDetailTarget(item),
                            },
                            {
                              label: "View Company",
                              onClick: () =>
                                router.push(`/companies/${item.companyId}`),
                            },
                            ...(item.invoiceNumber
                              ? [
                                  {
                                    label: "Open Invoices",
                                    onClick: () =>
                                      router.push("/platform-invoices"),
                                  },
                                ]
                              : []),
                            ...(item.status === "Pending" ||
                            item.status === "Failed"
                              ? [
                                  {
                                    label: "Mark Successful",
                                    onClick: () =>
                                      requestConfirm(item, "mark_successful"),
                                  },
                                ]
                              : []),
                            ...(item.status === "Pending"
                              ? [
                                  {
                                    label: "Mark Failed",
                                    tone: "warning" as const,
                                    onClick: () =>
                                      requestConfirm(item, "mark_failed"),
                                  },
                                ]
                              : []),
                            ...(item.status === "Failed"
                              ? [
                                  {
                                    label: "Retry Payment",
                                    onClick: () =>
                                      requestConfirm(item, "retry"),
                                  },
                                ]
                              : []),
                            ...(item.status === "Successful"
                              ? [
                                  {
                                    label: "Issue Refund",
                                    tone: "danger" as const,
                                    separatorBefore: true,
                                    onClick: () =>
                                      requestConfirm(item, "refund"),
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
              itemLabel="transactions"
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
          title="Record Payment"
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
                setCreateForm((prev) => ({
                  ...prev,
                  organisationId: value,
                  invoiceId: "",
                }))
              }
              options={organisations.map((org) => ({
                value: org.id,
                label: org.name,
              }))}
              placeholder="Select company"
            />
            <CustomSelect
              label="Linked invoice"
              value={createForm.invoiceId}
              onChange={(value) =>
                setCreateForm((prev) => ({ ...prev, invoiceId: value }))
              }
              options={[
                { value: "", label: "No linked invoice" },
                ...invoicesForCreate.map((invoice) => ({
                  value: invoice.id,
                  label: `${invoice.invoiceNumber} · ${formatPaymentAmount(invoice.amount)}`,
                })),
              ]}
            />
            <CustomSelect
              label="Method"
              value={createForm.method}
              onChange={(value) =>
                setCreateForm((prev) => ({
                  ...prev,
                  method: value as ApiPlatformPaymentMethod,
                }))
              }
              options={paymentMethodOptions.map((item) => ({
                value: methodToApi[item],
                label: item,
              }))}
            />
            <CustomSelect
              label="Status"
              value={createForm.status}
              onChange={(value) =>
                setCreateForm((prev) => ({
                  ...prev,
                  status: value as CreateFormState["status"],
                }))
              }
              options={[
                { value: "pending", label: "Pending" },
                { value: "successful", label: "Successful" },
                { value: "failed", label: "Failed" },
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
                placeholder={
                  createForm.invoiceId
                    ? "Leave blank to use invoice amount"
                    : "Required without invoice"
                }
                className="h-11 w-full rounded-xl border border-border bg-white px-3 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
            </div>
            {createForm.status === "failed" ? (
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-navy">
                  Failure reason
                </label>
                <input
                  type="text"
                  value={createForm.failureReason}
                  onChange={(event) =>
                    setCreateForm((prev) => ({
                      ...prev,
                      failureReason: event.target.value,
                    }))
                  }
                  placeholder="e.g. Insufficient funds"
                  className="h-11 w-full rounded-xl border border-border bg-white px-3 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
              </div>
            ) : null}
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
                {saving ? "Saving…" : "Record Payment"}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {detailTarget ? (
        <Modal
          title={detailTarget.reference}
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
              <DetailRow
                label="Amount"
                value={formatPaymentAmount(detailTarget.amount)}
              />
              <DetailRow label="Method" value={detailTarget.method} />
              <DetailRow
                label="Channel"
                value={detailTarget.channel.replaceAll("_", " ")}
              />
              <DetailRow
                label="Invoice"
                value={detailTarget.invoiceNumber ?? "—"}
              />
              <DetailRow label="Processed" value={detailTarget.processedAt} />
              <DetailRow
                label="Refunded"
                value={detailTarget.refundedAt ?? "—"}
              />
              <DetailRow
                label="Failure reason"
                value={detailTarget.failureReason ?? "—"}
              />
              <DetailRow label="Currency" value={detailTarget.currency} />
            </div>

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
          reference={confirmTarget.reference}
          companyName={confirmTarget.companyName}
          amount={formatPaymentAmount(confirmTarget.amount)}
          confirming={confirming}
          failReason={failReason}
          onFailReasonChange={setFailReason}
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
  hintTone?: "muted" | "success" | "warning" | "danger";
}) {
  const hintClass =
    hintTone === "success"
      ? "text-primary"
      : hintTone === "warning"
        ? "text-warning"
        : hintTone === "danger"
          ? "text-danger"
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
      <p className="mt-1 text-sm font-semibold capitalize text-navy">{value}</p>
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
  reference,
  companyName,
  amount,
  confirming,
  failReason,
  onFailReasonChange,
  onCancel,
  onConfirm,
}: {
  action: Exclude<ConfirmAction, null>;
  reference: string;
  companyName: string;
  amount: string;
  confirming: boolean;
  failReason: string;
  onFailReasonChange: (value: string) => void;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const copy = {
    refund: {
      title: "Issue refund?",
      body: `Refund ${amount} for ${reference} (${companyName}).`,
      confirm: "Issue Refund",
      danger: true,
    },
    retry: {
      title: "Retry payment?",
      body: `Queue another payment attempt for ${reference} (${companyName}).`,
      confirm: "Retry Payment",
      danger: false,
    },
    mark_successful: {
      title: "Mark as successful?",
      body: `Confirm settlement for ${reference} (${companyName}).`,
      confirm: "Mark Successful",
      danger: false,
    },
    mark_failed: {
      title: "Mark as failed?",
      body: `Mark ${reference} (${companyName}) as failed.`,
      confirm: "Mark Failed",
      danger: true,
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
        {action === "mark_failed" ? (
          <input
            type="text"
            value={failReason}
            onChange={(event) => onFailReasonChange(event.target.value)}
            placeholder="Failure reason (optional)"
            className="mt-4 h-11 w-full rounded-xl border border-border bg-white px-3 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/15"
          />
        ) : null}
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
