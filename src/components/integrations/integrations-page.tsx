"use client";

import {
  FormEvent,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import {
  FieldInput,
  FieldLabel,
  FieldTextarea,
} from "@/components/companies/form-fields";
import { CloseIcon } from "@/components/icons";
import { CustomSelect } from "@/components/ui/custom-select";
import { RowActionsMenu } from "@/components/ui/row-actions-menu";
import {
  createDemoIntegrations,
  formatIntegrationTimestamp,
  getIntegrationStats,
  integrationCategoryOptions,
  integrationQuickTabs,
  integrationStatusOptions,
  matchesIntegrationQuickTab,
  type IntegrationCategory,
  type IntegrationEnvironment,
  type IntegrationQuickTab,
  type IntegrationRecord,
  type IntegrationStatus,
} from "@/lib/demo-integrations";
import { toast } from "@/lib/toast";

type ConfirmAction = "connect" | "disconnect" | "disable" | null;

type ConfigForm = {
  environment: IntegrationEnvironment;
  publicKey: string;
  secretKey: string;
  webhookUrl: string;
  configNotes: string;
  enabled: boolean;
};

function StatusPill({ status }: { status: IntegrationStatus }) {
  const styles: Record<IntegrationStatus, string> = {
    Connected: "bg-[#e8f9ea] text-primary",
    Disconnected: "bg-surface text-muted",
    Error: "bg-[#fdecee] text-danger",
    "Coming soon": "bg-[#eef2ff] text-[#3b5bdb]",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function CategoryPill({ category }: { category: IntegrationCategory }) {
  return (
    <span className="inline-flex whitespace-nowrap rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-muted">
      {category}
    </span>
  );
}

export function IntegrationsPage() {
  const [items, setItems] = useState<IntegrationRecord[]>(() =>
    createDemoIntegrations(),
  );
  const [search, setSearch] = useState("");
  const [quickTab, setQuickTab] = useState<IntegrationQuickTab>("all");
  const [category, setCategory] = useState<IntegrationCategory | "all">("all");
  const [status, setStatus] = useState<IntegrationStatus | "all">("all");
  const [detailTarget, setDetailTarget] = useState<IntegrationRecord | null>(
    null,
  );
  const [configTarget, setConfigTarget] = useState<IntegrationRecord | null>(
    null,
  );
  const [form, setForm] = useState<ConfigForm>({
    environment: "Live",
    publicKey: "",
    secretKey: "",
    webhookUrl: "",
    configNotes: "",
    enabled: true,
  });
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [confirmTarget, setConfirmTarget] = useState<IntegrationRecord | null>(
    null,
  );

  const stats = useMemo(() => getIntegrationStats(items), [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (!matchesIntegrationQuickTab(item, quickTab)) return false;
      if (category !== "all" && item.category !== category) return false;
      if (status !== "all" && item.status !== status) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.provider.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q)
      );
    });
  }, [items, search, quickTab, category, status]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    quickTab !== "all" ||
    category !== "all" ||
    status !== "all";

  useEffect(() => {
    setDetailTarget((current) => {
      if (!current) return current;
      return items.find((item) => item.id === current.id) ?? null;
    });
  }, [items]);

  function clearFilters() {
    setSearch("");
    setQuickTab("all");
    setCategory("all");
    setStatus("all");
  }

  function openConfigure(item: IntegrationRecord) {
    if (item.status === "Coming soon") {
      toast.error(
        "Not available yet",
        `${item.name} is scheduled for a later release.`,
      );
      return;
    }
    setConfigTarget(item);
    setForm({
      environment: item.environment === "N/A" ? "Live" : item.environment,
      publicKey: "",
      secretKey: "",
      webhookUrl: item.webhookUrl ?? "",
      configNotes: item.configNotes,
      enabled: item.enabled,
    });
  }

  function requestConfirm(
    item: IntegrationRecord,
    action: Exclude<ConfirmAction, null>,
  ) {
    if (item.status === "Coming soon" && action === "connect") {
      toast.error(
        "Not available yet",
        `${item.name} is scheduled for a later release.`,
      );
      return;
    }
    setConfirmTarget(item);
    setConfirmAction(action);
  }

  function applyConfirm() {
    if (!confirmTarget || !confirmAction) return;
    setConfirming(true);

    const now = new Date().toISOString();
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== confirmTarget.id) return item;
        if (confirmAction === "connect") {
          return {
            ...item,
            status: "Connected",
            enabled: true,
            environment:
              item.environment === "N/A" ? "Live" : item.environment,
            lastError: null,
            lastSyncedAt: now,
            secretHint: item.secretHint ?? "••••••••connected",
            updatedAt: now,
          };
        }
        if (confirmAction === "disconnect") {
          return {
            ...item,
            status: "Disconnected",
            enabled: false,
            lastSyncedAt: null,
            lastError: null,
            secretHint: null,
            publicKeyHint: null,
            updatedAt: now,
          };
        }
        return {
          ...item,
          enabled: false,
          status: item.status === "Error" ? "Disconnected" : item.status,
          updatedAt: now,
        };
      }),
    );

    const labels = {
      connect: "Connected",
      disconnect: "Disconnected",
      disable: "Disabled",
    } as const;
    toast.success(labels[confirmAction], confirmTarget.name);
    setConfirmAction(null);
    setConfirmTarget(null);
    setConfirming(false);
  }

  function saveConfig(event: FormEvent) {
    event.preventDefault();
    if (!configTarget) return;

    if (!form.secretKey.trim() && !configTarget.secretHint) {
      toast.error("Missing credentials", "Provide a secret key or token.");
      return;
    }

    setSaving(true);
    const now = new Date().toISOString();
    const secretHint = form.secretKey.trim()
      ? `••••••••${form.secretKey.trim().slice(-4)}`
      : configTarget.secretHint;
    const publicKeyHint = form.publicKey.trim()
      ? `••••••••${form.publicKey.trim().slice(-4)}`
      : configTarget.publicKeyHint;

    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== configTarget.id) return item;
        return {
          ...item,
          environment: form.environment,
          webhookUrl: form.webhookUrl.trim() || null,
          configNotes: form.configNotes.trim(),
          enabled: form.enabled,
          status: form.enabled
            ? item.status === "Error"
              ? "Connected"
              : item.status === "Disconnected"
                ? "Connected"
                : item.status
            : "Disconnected",
          lastError: form.enabled ? null : item.lastError,
          lastSyncedAt: form.enabled ? now : item.lastSyncedAt,
          secretHint: form.enabled ? secretHint : null,
          publicKeyHint: form.enabled ? publicKeyHint : null,
          updatedAt: now,
        };
      }),
    );

    toast.success("Integration saved", configTarget.name);
    setConfigTarget(null);
    setSaving(false);
  }

  return (
    <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl">
          <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
            Integrations
          </h1>
          <p className="mt-1.5 text-sm text-muted sm:text-base">
            Connect payment rails, email, storage, and messaging services used
            across the WorkVale platform.
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Catalog"
          value={stats.total}
          hint="Platform integrations"
        />
        <StatCard
          label="Connected"
          value={stats.connected}
          hint="Live and healthy"
          hintTone="success"
        />
        <StatCard
          label="Needs attention"
          value={stats.attention}
          hint="Errors or failed sync"
          hintTone="danger"
        />
        <StatCard
          label="Available"
          value={stats.available}
          hint="Disconnected or coming soon"
          hintTone="info"
        />
      </div>

      <div className="rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <div className="flex flex-col gap-4 border-b border-border px-5 py-4">
          <div className="flex flex-wrap gap-2">
            {integrationQuickTabs.map((tab) => {
              const active = quickTab === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setQuickTab(tab.value)}
                  className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
                    active
                      ? "bg-primary text-white"
                      : "bg-surface text-muted hover:text-navy"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <label className="relative min-w-0 flex-1">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search integrations…"
                className="h-10 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2 lg:w-[420px]">
              <CustomSelect
                value={category}
                onChange={(value) =>
                  setCategory(value as IntegrationCategory | "all")
                }
                options={integrationCategoryOptions}
              />
              <CustomSelect
                value={status}
                onChange={(value) =>
                  setStatus(value as IntegrationStatus | "all")
                }
                options={integrationStatusOptions}
              />
            </div>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="text-sm font-semibold text-primary hover:underline"
              >
                Clear
              </button>
            ) : null}
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No integrations match"
            description="Try another search or clear filters to see the full catalog."
            actionLabel="Clear filters"
            onAction={clearFilters}
          />
        ) : (
          <div className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="flex flex-col rounded-2xl border border-border bg-white p-5 shadow-[0_4px_16px_rgba(5,28,61,0.03)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white"
                      style={{ backgroundColor: item.accent }}
                    >
                      {item.initials}
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-semibold text-navy">
                        {item.name}
                      </h3>
                      <p className="truncate text-xs text-muted">
                        {item.provider}
                      </p>
                    </div>
                  </div>
                  <RowActionsMenu
                    aria-label={`Actions for ${item.name}`}
                    items={[
                      {
                        label: "View details",
                        onClick: () => setDetailTarget(item),
                      },
                      ...(item.status !== "Coming soon"
                        ? [
                            {
                              label: "Configure",
                              onClick: () => openConfigure(item),
                            },
                          ]
                        : []),
                      ...(item.status === "Connected" || item.status === "Error"
                        ? [
                            {
                              label: "Disconnect",
                              onClick: () =>
                                requestConfirm(item, "disconnect"),
                              tone: "danger" as const,
                            },
                          ]
                        : item.status === "Disconnected"
                          ? [
                              {
                                label: "Connect",
                                onClick: () =>
                                  requestConfirm(item, "connect"),
                              },
                            ]
                          : []),
                    ]}
                  />
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <StatusPill status={item.status} />
                  <CategoryPill category={item.category} />
                  {item.environment !== "N/A" ? (
                    <span className="inline-flex whitespace-nowrap rounded-full bg-[#e8f4ff] px-2.5 py-1 text-xs font-semibold text-[#1769ad]">
                      {item.environment}
                    </span>
                  ) : null}
                </div>

                <p className="mt-3 line-clamp-3 flex-1 text-sm text-muted">
                  {item.description}
                </p>

                <div className="mt-4 space-y-1 border-t border-border pt-3 text-xs text-muted">
                  <p>
                    Last sync:{" "}
                    <span className="font-medium text-navy">
                      {formatIntegrationTimestamp(item.lastSyncedAt)}
                    </span>
                  </p>
                  {item.lastError ? (
                    <p className="line-clamp-2 font-medium text-danger">
                      {item.lastError}
                    </p>
                  ) : (
                    <p>
                      Updated{" "}
                      <span className="font-medium text-navy">
                        {formatIntegrationTimestamp(item.updatedAt)}
                      </span>
                    </p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setDetailTarget(item)}
                    className="rounded-xl border border-border px-3 py-2 text-sm font-semibold text-navy transition hover:bg-surface"
                  >
                    Details
                  </button>
                  <button
                    type="button"
                    onClick={() => openConfigure(item)}
                    disabled={item.status === "Coming soon"}
                    className="rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Configure
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {detailTarget ? (
        <Modal
          title={detailTarget.name}
          onClose={() => setDetailTarget(null)}
        >
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill status={detailTarget.status} />
              <CategoryPill category={detailTarget.category} />
              {detailTarget.environment !== "N/A" ? (
                <span className="inline-flex rounded-full bg-[#e8f4ff] px-2.5 py-1 text-xs font-semibold text-[#1769ad]">
                  {detailTarget.environment}
                </span>
              ) : null}
            </div>

            <p className="text-sm text-muted">{detailTarget.description}</p>

            <dl className="grid gap-3 sm:grid-cols-2">
              <DetailField label="Provider" value={detailTarget.provider} />
              <DetailField label="Slug" value={detailTarget.slug} />
              <DetailField
                label="Enabled"
                value={detailTarget.enabled ? "Yes" : "No"}
              />
              <DetailField
                label="Last sync"
                value={formatIntegrationTimestamp(detailTarget.lastSyncedAt)}
              />
              <DetailField
                label="Public key"
                value={detailTarget.publicKeyHint ?? "—"}
              />
              <DetailField
                label="Secret"
                value={detailTarget.secretHint ?? "—"}
              />
              <DetailField
                label="Webhook"
                value={detailTarget.webhookUrl ?? "—"}
                className="sm:col-span-2"
              />
              <DetailField
                label="Notes"
                value={detailTarget.configNotes || "—"}
                className="sm:col-span-2"
              />
            </dl>

            {detailTarget.lastError ? (
              <div className="rounded-xl border border-danger/20 bg-[#fdecee] px-4 py-3 text-sm text-danger">
                {detailTarget.lastError}
              </div>
            ) : null}

            <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
              {detailTarget.docsUrl !== "#" ? (
                <a
                  href={detailTarget.docsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
                >
                  Provider docs
                </a>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  setDetailTarget(null);
                  openConfigure(detailTarget);
                }}
                disabled={detailTarget.status === "Coming soon"}
                className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                Configure
              </button>
            </div>
          </div>
        </Modal>
      ) : null}

      {configTarget ? (
        <Modal
          title={`Configure ${configTarget.name}`}
          onClose={() => {
            if (saving) return;
            setConfigTarget(null);
          }}
        >
          <form onSubmit={saveConfig} className="space-y-4">
            <p className="text-sm text-muted">
              Demo configuration only — values stay in this session until the
              platform integrations API is wired.
            </p>

            <div>
              <FieldLabel>Environment</FieldLabel>
              <CustomSelect
                value={form.environment}
                onChange={(value) =>
                  setForm((prev) => ({
                    ...prev,
                    environment: value as IntegrationEnvironment,
                  }))
                }
                options={[
                  { value: "Live", label: "Live" },
                  { value: "Test", label: "Test" },
                ]}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FieldInput
                id="integration-public-key"
                label="Public / client key"
                value={form.publicKey}
                onChange={(value) =>
                  setForm((prev) => ({ ...prev, publicKey: value }))
                }
                placeholder={
                  configTarget.publicKeyHint
                    ? `Replace ${configTarget.publicKeyHint}`
                    : "Optional"
                }
              />
              <FieldInput
                id="integration-secret-key"
                label="Secret / token"
                value={form.secretKey}
                onChange={(value) =>
                  setForm((prev) => ({ ...prev, secretKey: value }))
                }
                placeholder={
                  configTarget.secretHint
                    ? `Replace ${configTarget.secretHint}`
                    : "Required to connect"
                }
                type="password"
              />
            </div>

            <FieldInput
              id="integration-webhook"
              label="Webhook URL"
              value={form.webhookUrl}
              onChange={(value) =>
                setForm((prev) => ({ ...prev, webhookUrl: value }))
              }
              placeholder="https://api.workvale…/webhooks/…"
            />

            <FieldTextarea
              id="integration-notes"
              label="Notes"
              value={form.configNotes}
              onChange={(value) =>
                setForm((prev) => ({ ...prev, configNotes: value }))
              }
              placeholder="Internal notes for ops"
            />

            <label className="flex items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3">
              <input
                type="checkbox"
                checked={form.enabled}
                onChange={(event) =>
                  setForm((prev) => ({
                    ...prev,
                    enabled: event.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
              />
              <span className="text-sm font-semibold text-navy">
                Enable this integration
              </span>
            </label>

            <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
              <button
                type="button"
                disabled={saving}
                onClick={() => setConfigTarget(null)}
                className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
              >
                {saving ? "Saving…" : "Save configuration"}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {confirmAction && confirmTarget ? (
        <ConfirmModal
          action={confirmAction}
          name={confirmTarget.name}
          confirming={confirming}
          onCancel={() => {
            if (confirming) return;
            setConfirmAction(null);
            setConfirmTarget(null);
          }}
          onConfirm={applyConfirm}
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
  hintTone?: "muted" | "success" | "info" | "danger";
}) {
  const hintClass =
    hintTone === "success"
      ? "text-primary"
      : hintTone === "info"
        ? "text-[#1769ad]"
        : hintTone === "danger"
          ? "text-danger"
          : "text-muted";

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

function DetailField({
  label,
  value,
  className = "",
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <dt className="text-xs font-medium text-muted">{label}</dt>
      <dd className="mt-1 break-all text-sm font-semibold text-navy">{value}</dd>
    </div>
  );
}

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy/40 p-4 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-[0_24px_60px_rgba(5,28,61,0.18)]"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <h3 className="text-lg font-semibold text-navy">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-primary transition hover:bg-primary/10"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ConfirmModal({
  action,
  name,
  confirming,
  onCancel,
  onConfirm,
}: {
  action: Exclude<ConfirmAction, null>;
  name: string;
  confirming: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const copy =
    action === "connect"
      ? {
          heading: "Connect integration?",
          body: `Mark ${name} as connected for this demo session.`,
          confirm: "Connect",
          danger: false,
        }
      : action === "disconnect"
        ? {
            heading: "Disconnect integration?",
            body: `${name} will stop processing events until reconnected.`,
            confirm: "Disconnect",
            danger: true,
          }
        : {
            heading: "Disable integration?",
            body: `${name} will remain configured but inactive.`,
            confirm: "Disable",
            danger: true,
          };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-navy/40 p-4 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-[0_24px_60px_rgba(5,28,61,0.18)]"
      >
        <h3 className="text-lg font-semibold text-navy">{copy.heading}</h3>
        <p className="mt-2 text-sm text-muted">{copy.body}</p>
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            disabled={confirming}
            onClick={onCancel}
            className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={confirming}
            onClick={onConfirm}
            className={`rounded-xl px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50 ${
              copy.danger
                ? "bg-danger hover:bg-danger/90"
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
