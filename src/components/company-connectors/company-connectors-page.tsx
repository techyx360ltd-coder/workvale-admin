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
  connectorCapabilityOptions,
  connectorCategoryOptions,
  connectorPlanOptions,
  connectorQuickTabs,
  connectorVisibilityOptions,
  createDemoCompanyConnectors,
  formatConnectorTimestamp,
  formatPlanAccess,
  getConnectorStats,
  matchesConnectorQuickTab,
  type CompanyConnectorRecord,
  type ConnectorCapability,
  type ConnectorCategory,
  type ConnectorQuickTab,
  type ConnectorVisibility,
} from "@/lib/demo-company-connectors";
import { toast } from "@/lib/toast";

type ConfirmAction = "show" | "hide" | "coming" | null;

type EditorForm = {
  name: string;
  provider: string;
  category: ConnectorCategory;
  visibility: ConnectorVisibility;
  description: string;
  capabilities: ConnectorCapability[];
  planAccess: string[];
  docsUrl: string;
  notes: string;
};

const emptyForm: EditorForm = {
  name: "",
  provider: "",
  category: "HRIS & Workforce",
  visibility: "Hidden",
  description: "",
  capabilities: ["Import employees"],
  planAccess: [],
  docsUrl: "",
  notes: "",
};

function VisibilityPill({ visibility }: { visibility: ConnectorVisibility }) {
  const styles: Record<ConnectorVisibility, string> = {
    Visible: "bg-[#e8f9ea] text-primary",
    Hidden: "bg-surface text-muted",
    "Coming soon": "bg-[#eef2ff] text-[#3b5bdb]",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[visibility]}`}
    >
      {visibility}
    </span>
  );
}

function CategoryPill({ category }: { category: ConnectorCategory }) {
  return (
    <span className="inline-flex whitespace-nowrap rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-muted">
      {category}
    </span>
  );
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function initialsFromName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CC";
  if (parts.length === 1) return parts[0].slice(0, 3).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

export function CompanyConnectorsPage() {
  const [items, setItems] = useState<CompanyConnectorRecord[]>(() =>
    createDemoCompanyConnectors(),
  );
  const [search, setSearch] = useState("");
  const [quickTab, setQuickTab] = useState<ConnectorQuickTab>("all");
  const [category, setCategory] = useState<ConnectorCategory | "all">("all");
  const [visibility, setVisibility] = useState<ConnectorVisibility | "all">(
    "all",
  );
  const [detailTarget, setDetailTarget] =
    useState<CompanyConnectorRecord | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<CompanyConnectorRecord | null>(null);
  const [form, setForm] = useState<EditorForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [confirmTarget, setConfirmTarget] =
    useState<CompanyConnectorRecord | null>(null);

  const stats = useMemo(() => getConnectorStats(items), [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items
      .filter((item) => {
        if (!matchesConnectorQuickTab(item, quickTab)) return false;
        if (category !== "all" && item.category !== category) return false;
        if (visibility !== "all" && item.visibility !== visibility)
          return false;
        if (!q) return true;
        return (
          item.name.toLowerCase().includes(q) ||
          item.provider.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.slug.toLowerCase().includes(q) ||
          item.capabilities.some((cap) => cap.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (quickTab === "popular") {
          return b.companiesConnected - a.companiesConnected;
        }
        return a.sortOrder - b.sortOrder;
      });
  }, [items, search, quickTab, category, visibility]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    quickTab !== "all" ||
    category !== "all" ||
    visibility !== "all";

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
    setVisibility("all");
  }

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setEditorOpen(true);
  }

  function openEdit(item: CompanyConnectorRecord) {
    setEditing(item);
    setForm({
      name: item.name,
      provider: item.provider,
      category: item.category,
      visibility: item.visibility,
      description: item.description,
      capabilities: [...item.capabilities],
      planAccess: [...item.planAccess],
      docsUrl: item.docsUrl === "#" ? "" : item.docsUrl,
      notes: item.notes,
    });
    setEditorOpen(true);
  }

  function toggleCapability(capability: ConnectorCapability) {
    setForm((prev) => {
      const exists = prev.capabilities.includes(capability);
      return {
        ...prev,
        capabilities: exists
          ? prev.capabilities.filter((item) => item !== capability)
          : [...prev.capabilities, capability],
      };
    });
  }

  function togglePlan(plan: string) {
    setForm((prev) => {
      const exists = prev.planAccess.includes(plan);
      return {
        ...prev,
        planAccess: exists
          ? prev.planAccess.filter((item) => item !== plan)
          : [...prev.planAccess, plan],
      };
    });
  }

  function requestConfirm(
    item: CompanyConnectorRecord,
    action: Exclude<ConfirmAction, null>,
  ) {
    setConfirmTarget(item);
    setConfirmAction(action);
  }

  function applyConfirm() {
    if (!confirmTarget || !confirmAction) return;
    setConfirming(true);
    const now = new Date().toISOString();
    const nextVisibility: ConnectorVisibility =
      confirmAction === "show"
        ? "Visible"
        : confirmAction === "hide"
          ? "Hidden"
          : "Coming soon";

    setItems((prev) =>
      prev.map((item) =>
        item.id === confirmTarget.id
          ? { ...item, visibility: nextVisibility, updatedAt: now }
          : item,
      ),
    );

    toast.success(
      nextVisibility === "Visible"
        ? "Now visible to companies"
        : nextVisibility === "Hidden"
          ? "Hidden from companies"
          : "Marked coming soon",
      confirmTarget.name,
    );
    setConfirmAction(null);
    setConfirmTarget(null);
    setConfirming(false);
  }

  function saveConnector(event: FormEvent) {
    event.preventDefault();
    if (!form.name.trim() || !form.provider.trim()) {
      toast.error("Missing details", "Name and provider are required.");
      return;
    }
    if (form.capabilities.length === 0) {
      toast.error(
        "Select capabilities",
        "Choose at least one import or sync capability.",
      );
      return;
    }

    const slug = editing?.slug || slugify(form.name);
    if (!slug) {
      toast.error("Invalid name", "Name must produce a valid slug.");
      return;
    }

    setSaving(true);
    const now = new Date().toISOString();

    if (editing) {
      setItems((prev) =>
        prev.map((item) =>
          item.id === editing.id
            ? {
                ...item,
                name: form.name.trim(),
                provider: form.provider.trim(),
                category: form.category,
                visibility: form.visibility,
                description: form.description.trim(),
                capabilities: form.capabilities,
                planAccess: form.planAccess,
                docsUrl: form.docsUrl.trim() || "#",
                notes: form.notes.trim(),
                updatedAt: now,
              }
            : item,
        ),
      );
      toast.success("Connector updated", form.name.trim());
    } else {
      const created: CompanyConnectorRecord = {
        id: `conn-${slug}-${Date.now()}`,
        name: form.name.trim(),
        slug,
        provider: form.provider.trim(),
        category: form.category,
        visibility: form.visibility,
        description: form.description.trim(),
        initials: initialsFromName(form.name),
        accent: "#051c3d",
        capabilities: form.capabilities,
        planAccess: form.planAccess,
        companiesConnected: 0,
        docsUrl: form.docsUrl.trim() || "#",
        sortOrder: items.length + 1,
        notes: form.notes.trim(),
        updatedAt: now,
      };
      setItems((prev) => [...prev, created]);
      toast.success("Connector added", created.name);
    }

    setEditorOpen(false);
    setEditing(null);
    setSaving(false);
  }

  return (
    <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl">
          <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
            Company Connectors
          </h1>
          <p className="mt-1.5 text-sm text-muted sm:text-base">
            Control which third-party systems companies can see, connect to,
            and import data from in the company app.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex shrink-0 items-center justify-center rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          Add connector
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Catalog"
          value={stats.total}
          hint="Third-party connectors"
        />
        <StatCard
          label="Visible"
          value={stats.visible}
          hint="Shown in company Integrations"
          hintTone="success"
        />
        <StatCard
          label="Hidden / soon"
          value={stats.hidden + stats.comingSoon}
          hint={`${stats.hidden} hidden · ${stats.comingSoon} coming soon`}
          hintTone="info"
        />
        <StatCard
          label="Company connections"
          value={stats.companiesConnected}
          hint="Across all connectors"
        />
      </div>

      <div className="rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <div className="flex flex-col gap-4 border-b border-border px-5 py-4">
          <div className="flex flex-wrap gap-2">
            {connectorQuickTabs.map((tab) => {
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
                placeholder="Search connectors, providers, capabilities…"
                className="h-10 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2 lg:w-[420px]">
              <CustomSelect
                value={category}
                onChange={(value) =>
                  setCategory(value as ConnectorCategory | "all")
                }
                options={connectorCategoryOptions}
              />
              <CustomSelect
                value={visibility}
                onChange={(value) =>
                  setVisibility(value as ConnectorVisibility | "all")
                }
                options={connectorVisibilityOptions}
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
            title="No connectors match"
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
                      {
                        label: "Edit",
                        onClick: () => openEdit(item),
                      },
                      ...(item.visibility !== "Visible"
                        ? [
                            {
                              label: "Make visible",
                              onClick: () => requestConfirm(item, "show"),
                            },
                          ]
                        : [
                            {
                              label: "Hide from companies",
                              onClick: () => requestConfirm(item, "hide"),
                              tone: "warning" as const,
                            },
                          ]),
                      ...(item.visibility !== "Coming soon"
                        ? [
                            {
                              label: "Mark coming soon",
                              onClick: () => requestConfirm(item, "coming"),
                            },
                          ]
                        : []),
                    ]}
                  />
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <VisibilityPill visibility={item.visibility} />
                  <CategoryPill category={item.category} />
                </div>

                <p className="mt-3 line-clamp-3 flex-1 text-sm text-muted">
                  {item.description}
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {item.capabilities.slice(0, 3).map((capability) => (
                    <span
                      key={capability}
                      className="rounded-md bg-surface px-2 py-1 text-[11px] font-medium text-navy"
                    >
                      {capability}
                    </span>
                  ))}
                  {item.capabilities.length > 3 ? (
                    <span className="rounded-md bg-surface px-2 py-1 text-[11px] font-medium text-muted">
                      +{item.capabilities.length - 3}
                    </span>
                  ) : null}
                </div>

                <div className="mt-4 space-y-1 border-t border-border pt-3 text-xs text-muted">
                  <p>
                    Plans:{" "}
                    <span className="font-medium text-navy">
                      {formatPlanAccess(item.planAccess)}
                    </span>
                  </p>
                  <p>
                    Connected companies:{" "}
                    <span className="font-medium text-navy">
                      {item.companiesConnected.toLocaleString()}
                    </span>
                  </p>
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
                    onClick={() => openEdit(item)}
                    className="rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-white transition hover:bg-primary-hover"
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
              <VisibilityPill visibility={detailTarget.visibility} />
              <CategoryPill category={detailTarget.category} />
            </div>

            <p className="text-sm text-muted">{detailTarget.description}</p>

            <dl className="grid gap-3 sm:grid-cols-2">
              <DetailField label="Provider" value={detailTarget.provider} />
              <DetailField label="Slug" value={detailTarget.slug} />
              <DetailField
                label="Plan access"
                value={formatPlanAccess(detailTarget.planAccess)}
              />
              <DetailField
                label="Companies connected"
                value={detailTarget.companiesConnected.toLocaleString()}
              />
              <DetailField
                label="Updated"
                value={formatConnectorTimestamp(detailTarget.updatedAt)}
              />
              <DetailField
                label="Docs"
                value={
                  detailTarget.docsUrl === "#" ? "—" : detailTarget.docsUrl
                }
              />
              <DetailField
                label="Capabilities"
                value={detailTarget.capabilities.join(", ")}
                className="sm:col-span-2"
              />
              <DetailField
                label="Notes"
                value={detailTarget.notes || "—"}
                className="sm:col-span-2"
              />
            </dl>

            <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
              {detailTarget.visibility !== "Visible" ? (
                <button
                  type="button"
                  onClick={() => {
                    setDetailTarget(null);
                    requestConfirm(detailTarget, "show");
                  }}
                  className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
                >
                  Make visible
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setDetailTarget(null);
                    requestConfirm(detailTarget, "hide");
                  }}
                  className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
                >
                  Hide
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setDetailTarget(null);
                  openEdit(detailTarget);
                }}
                className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
              >
                Configure
              </button>
            </div>
          </div>
        </Modal>
      ) : null}

      {editorOpen ? (
        <Modal
          title={editing ? `Configure ${editing.name}` : "Add connector"}
          onClose={() => {
            if (saving) return;
            setEditorOpen(false);
            setEditing(null);
          }}
        >
          <form onSubmit={saveConnector} className="space-y-4">
            <p className="text-sm text-muted">
              Demo catalog only — visibility and plan gates stay in this
              session until the connectors API is wired.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <FieldInput
                id="connector-name"
                label="Name"
                required
                value={form.name}
                onChange={(value) =>
                  setForm((prev) => ({ ...prev, name: value }))
                }
                placeholder="e.g. SeamlessHR"
              />
              <FieldInput
                id="connector-provider"
                label="Provider"
                required
                value={form.provider}
                onChange={(value) =>
                  setForm((prev) => ({ ...prev, provider: value }))
                }
                placeholder="Vendor name"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel>Category</FieldLabel>
                <CustomSelect
                  value={form.category}
                  onChange={(value) =>
                    setForm((prev) => ({
                      ...prev,
                      category: value as ConnectorCategory,
                    }))
                  }
                  options={connectorCategoryOptions.filter(
                    (option) => option.value !== "all",
                  )}
                />
              </div>
              <div>
                <FieldLabel>Visibility</FieldLabel>
                <CustomSelect
                  value={form.visibility}
                  onChange={(value) =>
                    setForm((prev) => ({
                      ...prev,
                      visibility: value as ConnectorVisibility,
                    }))
                  }
                  options={connectorVisibilityOptions.filter(
                    (option) => option.value !== "all",
                  )}
                />
              </div>
            </div>

            <FieldTextarea
              id="connector-description"
              label="Description"
              value={form.description}
              onChange={(value) =>
                setForm((prev) => ({ ...prev, description: value }))
              }
              placeholder="What companies can import or sync"
            />

            <div>
              <FieldLabel>Capabilities</FieldLabel>
              <div className="mt-2 flex flex-wrap gap-2">
                {connectorCapabilityOptions.map((capability) => {
                  const active = form.capabilities.includes(capability);
                  return (
                    <button
                      key={capability}
                      type="button"
                      onClick={() => toggleCapability(capability)}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? "bg-primary text-white"
                          : "bg-surface text-muted hover:text-navy"
                      }`}
                    >
                      {capability}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-muted">
                Leave plan boxes unchecked to show on all plans.
              </p>
            </div>

            <div>
              <FieldLabel>Plan access</FieldLabel>
              <div className="mt-2 flex flex-wrap gap-2">
                {connectorPlanOptions.map((plan) => {
                  const active = form.planAccess.includes(plan.value);
                  return (
                    <button
                      key={plan.value}
                      type="button"
                      onClick={() => togglePlan(plan.value)}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? "bg-navy text-white"
                          : "bg-surface text-muted hover:text-navy"
                      }`}
                    >
                      {plan.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <FieldInput
              id="connector-docs"
              label="Docs URL"
              value={form.docsUrl}
              onChange={(value) =>
                setForm((prev) => ({ ...prev, docsUrl: value }))
              }
              placeholder="https://"
            />

            <FieldTextarea
              id="connector-notes"
              label="Internal notes"
              value={form.notes}
              onChange={(value) =>
                setForm((prev) => ({ ...prev, notes: value }))
              }
              placeholder="Ops notes for platform staff"
            />

            <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setEditorOpen(false);
                  setEditing(null);
                }}
                className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
              >
                {saving ? "Saving…" : editing ? "Save changes" : "Add connector"}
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
  hintTone?: "muted" | "success" | "info";
}) {
  const hintClass =
    hintTone === "success"
      ? "text-primary"
      : hintTone === "info"
        ? "text-[#1769ad]"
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
    action === "show"
      ? {
          heading: "Make connector visible?",
          body: `${name} will appear in company Administration → Integrations for eligible plans.`,
          confirm: "Make visible",
          danger: false,
        }
      : action === "hide"
        ? {
            heading: "Hide connector from companies?",
            body: `${name} will no longer show for new connections. Existing connections stay until disconnected.`,
            confirm: "Hide",
            danger: true,
          }
        : {
            heading: "Mark as coming soon?",
            body: `${name} will show as unavailable until you make it visible.`,
            confirm: "Mark coming soon",
            danger: false,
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
