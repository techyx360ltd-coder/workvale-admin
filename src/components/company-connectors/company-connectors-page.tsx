"use client";

import {
  FormEvent,
  useCallback,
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
  createPlatformIntegration,
  listPlatformIntegrations,
  listSubscriptionPlans,
  updatePlatformIntegration,
  type ApiPlatformIntegration,
} from "@/lib/api";
import {
  connectorCapabilityOptions,
  connectorCategoryOptions,
  connectorPlanOptions,
  connectorQuickTabs,
  connectorVisibilityLabel,
  connectorVisibilityOptions,
  csvImportTargetOptions,
  formatConnectorTimestamp,
  formatPlanAccess,
  getConnectorStats,
  matchesConnectorQuickTab,
  type CompanyConnectorRecord,
  type ConnectorCategory,
  type ConnectorQuickTab,
  type ConnectorVisibility,
} from "@/lib/demo-company-connectors";
import { uploadPlatformIntegrationLogo } from "@/lib/integration-logo-upload";
import { resolveIntegrationLogoSrc } from "@/lib/integration-logos";
import { toast } from "@/lib/toast";

type ConfirmAction = "show" | "hide" | "coming" | null;

type EditorForm = {
  name: string;
  provider: string;
  category: string;
  visibility: ConnectorVisibility;
  description: string;
  features: string[];
  planAccess: string[];
  docsUrl: string;
  notes: string;
  logoUrl: string;
  importTargets: string[];
  googleClientId: string;
  googleClientSecret: string;
};

const emptyForm: EditorForm = {
  name: "",
  provider: "",
  category: "Messaging",
  visibility: "hidden",
  description: "",
  features: [],
  planAccess: [],
  docsUrl: "",
  notes: "",
  logoUrl: "",
  importTargets: [],
  googleClientId: "",
  googleClientSecret: "",
};

const GOOGLE_SHEETS_SLUG = "google-sheets";

function isGoogleSheetsConnector(
  item: Pick<CompanyConnectorRecord, "slug" | "config"> | null,
) {
  return (
    item?.slug === GOOGLE_SHEETS_SLUG ||
    item?.config?.providerType === "google_sheets"
  );
}

const allCsvImportTargets = csvImportTargetOptions.map((option) => option.value);

function isDataImportSetup(category: string, kind?: string) {
  return category === "Data import" || kind === "data_import";
}

function savedImportTargets(item: CompanyConnectorRecord | null) {
  if (!item || !isDataImportSetup(item.category, item.config?.kind)) return [];
  const saved = item.config?.importTargets;
  if (Array.isArray(saved)) return [...saved];
  if (item.config?.providerType && item.config.providerType !== "csv") {
    return [];
  }
  return [...allCsvImportTargets];
}

function orderedImportTargets(selected: string[]) {
  const known = allCsvImportTargets.filter((value) => selected.includes(value));
  const extra = selected.filter((value) => !known.includes(value));
  return [...known, ...extra];
}

function importTargetLabel(value: string) {
  return (
    csvImportTargetOptions.find((option) => option.value === value)?.label ??
    value
  );
}

function mapIntegration(row: ApiPlatformIntegration): CompanyConnectorRecord {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    provider: row.provider,
    category: row.category,
    visibility: row.visibility,
    description: row.description ?? "",
    initials: row.initials || "CC",
    accent: row.accent || "#051C3D",
    logoKey: row.logoKey ?? null,
    logoUrl: row.logoUrl ?? null,
    features: row.features ?? [],
    planAccess: row.planAccess ?? [],
    companiesConnected: row.companiesConnected ?? 0,
    docsUrl: row.docsUrl ?? "",
    sortOrder: row.sortOrder ?? 0,
    notes: row.notes ?? "",
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    config: row.config
      ? {
          kind: row.config.kind,
          providerType: row.config.providerType,
          importTargets: row.config.importTargets
            ? [...row.config.importTargets]
            : undefined,
          googleClientId: row.config.googleClientId,
          googleClientSecret: row.config.googleClientSecret,
        }
      : undefined,
  };
}

function VisibilityPill({ visibility }: { visibility: ConnectorVisibility }) {
  const styles: Record<ConnectorVisibility, string> = {
    visible: "bg-[#e8f9ea] text-primary",
    hidden: "bg-surface text-muted",
    coming_soon: "bg-[#eef2ff] text-[#3b5bdb]",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[visibility]}`}
    >
      {connectorVisibilityLabel(visibility)}
    </span>
  );
}

function CategoryPill({ category }: { category: string }) {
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

function ConnectorMark({
  item,
  size = "md",
}: {
  item: Pick<
    CompanyConnectorRecord,
    "logoUrl" | "logoKey" | "initials" | "accent"
  >;
  size?: "md" | "lg";
}) {
  const logoSrc = resolveIntegrationLogoSrc(item);
  const box = size === "lg" ? "h-12 w-12 text-sm" : "h-11 w-11 text-xs";

  if (logoSrc) {
    return (
      <span
        className={`relative ${box} shrink-0 overflow-hidden rounded-xl border border-border bg-white`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- static public brand marks */}
        <img
          src={logoSrc}
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
      </span>
    );
  }

  return (
    <span
      className={`flex ${box} shrink-0 items-center justify-center rounded-xl font-bold tracking-wide text-white`}
      style={{ backgroundColor: item.accent }}
    >
      {item.initials}
    </span>
  );
}

export function CompanyConnectorsPage() {
  const [items, setItems] = useState<CompanyConnectorRecord[]>([]);
  const [loading, setLoading] = useState(true);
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
  const [logoUploading, setLogoUploading] = useState(false);
  const [planOptions, setPlanOptions] = useState(connectorPlanOptions);

  const applyItems = useCallback((next: CompanyConnectorRecord[]) => {
    setItems(next);
    setDetailTarget((current) => {
      if (!current) return current;
      return next.find((item) => item.id === current.id) ?? null;
    });
  }, []);

  const loadIntegrations = useCallback(async () => {
    const data = await listPlatformIntegrations();
    applyItems(data.map(mapIntegration));
  }, [applyItems]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [plans] = await Promise.all([
          listSubscriptionPlans({ status: "active" }).catch(() => null),
          loadIntegrations(),
        ]);
        if (cancelled) return;
        if (plans?.length) {
          setPlanOptions(
            plans.map((plan) => ({
              value: plan.slug,
              label: plan.name,
            })),
          );
        }
      } catch (error) {
        if (cancelled) return;
        toast.error(
          "Could not load connectors",
          error instanceof Error ? error.message : "Please try again.",
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [loadIntegrations]);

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
          item.features.some((feature) => feature.toLowerCase().includes(q))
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

  const featureChoices = useMemo(() => {
    const extra = form.features.filter(
      (feature) => !connectorCapabilityOptions.includes(feature),
    );
    return [...connectorCapabilityOptions, ...extra];
  }, [form.features]);

  const editorCategoryOptions = useMemo(() => {
    const options = connectorCategoryOptions.filter(
      (option) => option.value !== "all",
    );
    if (
      form.category &&
      !options.some((option) => option.value === form.category)
    ) {
      return [{ value: form.category, label: form.category }, ...options];
    }
    return options;
  }, [form.category]);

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
      features: [...item.features],
      planAccess: [...item.planAccess],
      docsUrl: item.docsUrl === "#" ? "" : item.docsUrl,
      notes: item.notes,
      logoUrl: item.logoUrl ?? "",
      importTargets: savedImportTargets(item),
      googleClientId: item.config?.googleClientId ?? "",
      googleClientSecret: item.config?.googleClientSecret ?? "",
    });
    setEditorOpen(true);
  }

  function toggleFeature(feature: string) {
    setForm((prev) => {
      const exists = prev.features.includes(feature);
      return {
        ...prev,
        features: exists
          ? prev.features.filter((item) => item !== feature)
          : [...prev.features, feature],
      };
    });
  }

  function toggleImportTarget(target: string) {
    setForm((prev) => {
      const exists = prev.importTargets.includes(target);
      return {
        ...prev,
        importTargets: exists
          ? prev.importTargets.filter((item) => item !== target)
          : [...prev.importTargets, target],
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

  async function applyConfirm() {
    if (!confirmTarget || !confirmAction) return;
    setConfirming(true);
    const nextVisibility: ConnectorVisibility =
      confirmAction === "show"
        ? "visible"
        : confirmAction === "hide"
          ? "hidden"
          : "coming_soon";

    const targetName = confirmTarget.name;
    try {
      await updatePlatformIntegration(confirmTarget.id, {
        visibility: nextVisibility,
      });
    } catch (error) {
      toast.error(
        "Update failed",
        error instanceof Error ? error.message : "Please try again.",
      );
      setConfirming(false);
      return;
    }

    setConfirmAction(null);
    setConfirmTarget(null);
    setConfirming(false);
    toast.success(
      nextVisibility === "visible"
        ? "Now visible to companies"
        : nextVisibility === "hidden"
          ? "Hidden from companies"
          : "Marked coming soon",
      targetName,
    );

    try {
      await loadIntegrations();
    } catch (error) {
      toast.error(
        "Catalogue refresh failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  async function saveConnector(event: FormEvent) {
    event.preventDefault();
    if (!form.name.trim() || !form.provider.trim()) {
      toast.error("Missing details", "Name and provider are required.");
      return;
    }
    if (form.features.length === 0) {
      toast.error(
        "Select features",
        "Choose at least one feature for this connector.",
      );
      return;
    }

    const slug = editing?.slug || slugify(form.name);
    if (!slug) {
      toast.error("Invalid name", "Name must produce a valid slug.");
      return;
    }

    const dataImport = isDataImportSetup(
      form.category,
      editing?.config?.kind,
    );
    const googleSheets = isGoogleSheetsConnector(editing);
    const payload = {
      name: form.name.trim(),
      provider: form.provider.trim(),
      category: form.category,
      visibility: form.visibility,
      description: form.description.trim(),
      features: form.features,
      planAccess: form.planAccess,
      docsUrl: form.docsUrl.trim(),
      notes: form.notes.trim(),
      logoUrl: form.logoUrl.trim() || null,
      logoKey: null,
      config: dataImport
        ? {
            kind: "data_import",
            providerType: googleSheets ? "google_sheets" : "csv",
            importTargets: orderedImportTargets(form.importTargets),
            ...(googleSheets
              ? {
                  googleClientId: form.googleClientId.trim(),
                  googleClientSecret: form.googleClientSecret.trim(),
                }
              : {}),
          }
        : editing?.config
          ? { ...editing.config }
          : {},
    };

    setSaving(true);
    try {
      if (editing) {
        await updatePlatformIntegration(editing.id, payload);
      } else {
        await createPlatformIntegration({
          ...payload,
          slug,
          initials: initialsFromName(form.name),
        });
      }
    } catch (error) {
      toast.error(
        editing ? "Update failed" : "Create failed",
        error instanceof Error ? error.message : "Please try again.",
      );
      setSaving(false);
      return;
    }

    setEditorOpen(false);
    setEditing(null);
    setSaving(false);
    toast.success(
      editing ? "Connector updated" : "Connector added",
      payload.name,
    );

    try {
      await loadIntegrations();
    } catch (error) {
      toast.error(
        "Catalogue refresh failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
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
                placeholder="Search connectors, providers, features…"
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

        {loading && items.length === 0 ? (
          <div className="px-6 py-16 text-center text-sm text-muted">
            Loading connectors…
          </div>
        ) : filtered.length === 0 ? (
          items.length === 0 ? (
            <EmptyState
              title="No connectors yet"
              description="Add an integration to the catalogue so companies can see it."
              actionLabel="Add connector"
              onAction={openCreate}
            />
          ) : (
            <EmptyState
              title="No connectors match"
              description="Try another search or clear filters to see the full catalog."
              actionLabel="Clear filters"
              onAction={clearFilters}
            />
          )
        ) : (
          <div className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="flex flex-col rounded-2xl border border-border bg-white p-5 shadow-[0_4px_16px_rgba(5,28,61,0.03)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <ConnectorMark item={item} />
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
                      ...(item.visibility !== "visible"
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
                      ...(item.visibility !== "coming_soon"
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
                  {item.features.slice(0, 3).map((feature) => (
                    <span
                      key={feature}
                      className="rounded-md bg-surface px-2 py-1 text-[11px] font-medium text-navy"
                    >
                      {feature}
                    </span>
                  ))}
                  {item.features.length > 3 ? (
                    <span className="rounded-md bg-surface px-2 py-1 text-[11px] font-medium text-muted">
                      +{item.features.length - 3}
                    </span>
                  ) : null}
                </div>

                <div className="mt-4 space-y-1 border-t border-border pt-3 text-xs text-muted">
                  <p>
                    Plans:{" "}
                    <span className="font-medium text-navy">
                      {formatPlanAccess(item.planAccess, planOptions)}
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
            <div className="flex items-center gap-3">
              <ConnectorMark item={detailTarget} size="lg" />
              <div className="flex flex-wrap items-center gap-2">
                <VisibilityPill visibility={detailTarget.visibility} />
                <CategoryPill category={detailTarget.category} />
              </div>
            </div>

            <p className="text-sm text-muted">{detailTarget.description}</p>

            <dl className="grid gap-3 sm:grid-cols-2">
              <DetailField label="Provider" value={detailTarget.provider} />
              <DetailField label="Slug" value={detailTarget.slug} />
              <DetailField
                label="Plan access"
                value={formatPlanAccess(detailTarget.planAccess, planOptions)}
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
                  detailTarget.docsUrl && detailTarget.docsUrl !== "#"
                    ? detailTarget.docsUrl
                    : "—"
                }
              />
              <DetailField
                label="Features"
                value={
                  detailTarget.features.length > 0
                    ? detailTarget.features.join(", ")
                    : "—"
                }
                className="sm:col-span-2"
              />
              {detailTarget.config?.kind === "data_import" ? (
                <DetailField
                  label="Companies can import"
                  value={
                    detailTarget.config.importTargets &&
                    detailTarget.config.importTargets.length > 0
                      ? detailTarget.config.importTargets
                          .map(importTargetLabel)
                          .join(", ")
                      : "None"
                  }
                  className="sm:col-span-2"
                />
              ) : null}
              {isGoogleSheetsConnector(detailTarget) ? (
                <DetailField
                  label="Google OAuth"
                  value={
                    detailTarget.config?.googleClientId
                      ? `Configured · ${detailTarget.config.googleClientId.slice(0, 18)}…`
                      : "Client ID and Secret not set"
                  }
                  className="sm:col-span-2"
                />
              ) : null}
              <DetailField
                label="Notes"
                value={detailTarget.notes || "—"}
                className="sm:col-span-2"
              />
            </dl>

            <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
              {detailTarget.visibility !== "visible" ? (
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
              Visibility and plan access control what companies see in their
              integrations catalogue.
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

            <div>
              <FieldLabel>Logo</FieldLabel>
              <p className="mt-1 text-xs text-muted">
                Upload a square mark (PNG, JPEG, or WebP · max 5MB). Companies
                see this logo in their integrations catalogue.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-surface text-xs font-bold text-muted">
                  {form.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- uploaded Cloudinary mark
                    <img
                      src={form.logoUrl}
                      alt=""
                      className="absolute inset-0 h-full w-full object-cover object-center"
                    />
                  ) : (
                    "Logo"
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <label
                    className={`rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface ${
                      logoUploading || saving
                        ? "pointer-events-none opacity-60"
                        : "cursor-pointer"
                    }`}
                  >
                    {logoUploading ? "Uploading…" : "Upload logo"}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      disabled={logoUploading || saving}
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = "";
                        if (!file) return;
                        setLogoUploading(true);
                        void uploadPlatformIntegrationLogo(file)
                          .then((uploaded) => {
                            setForm((prev) => ({
                              ...prev,
                              logoUrl: uploaded.url,
                            }));
                            toast.success(
                              "Logo uploaded",
                              "Save the connector to publish it to companies.",
                            );
                          })
                          .catch((error) => {
                            toast.error(
                              "Logo upload failed",
                              error instanceof Error
                                ? error.message
                                : "Please try again.",
                            );
                          })
                          .finally(() => setLogoUploading(false));
                      }}
                    />
                  </label>
                  {form.logoUrl ? (
                    <button
                      type="button"
                      disabled={logoUploading || saving}
                      onClick={() =>
                        setForm((prev) => ({ ...prev, logoUrl: "" }))
                      }
                      className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-danger hover:bg-[#fdecee] disabled:opacity-60"
                    >
                      Remove
                    </button>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel>Category</FieldLabel>
                <CustomSelect
                  value={form.category}
                  onChange={(value) =>
                    setForm((prev) => {
                      const category = value as ConnectorCategory;
                      const turningOnDataImport =
                        category === "Data import" &&
                        prev.category !== "Data import";
                      const hasSavedTargetList = Array.isArray(
                        editing?.config?.importTargets,
                      );
                      const shouldDefaultAll =
                        turningOnDataImport &&
                        prev.importTargets.length === 0 &&
                        !hasSavedTargetList;
                      return {
                        ...prev,
                        category,
                        importTargets: shouldDefaultAll
                          ? [...allCsvImportTargets]
                          : prev.importTargets,
                      };
                    })
                  }
                  options={editorCategoryOptions}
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
              <FieldLabel>Features</FieldLabel>
              <div className="mt-2 flex flex-wrap gap-2">
                {featureChoices.map((feature) => {
                  const active = form.features.includes(feature);
                  return (
                    <button
                      key={feature}
                      type="button"
                      onClick={() => toggleFeature(feature)}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? "bg-primary text-white"
                          : "bg-surface text-muted hover:text-navy"
                      }`}
                    >
                      {feature}
                    </button>
                  );
                })}
              </div>
            </div>

            {isDataImportSetup(form.category, editing?.config?.kind) ? (
              <div className="space-y-4">
                {isGoogleSheetsConnector(editing) ? (
                  <div className="rounded-xl border border-border bg-surface/40 p-4">
                    <p className="text-sm font-semibold text-navy">
                      Google OAuth app
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      From Google Cloud Console. Redirect URI must be{" "}
                      <span className="font-mono text-[11px] text-navy">
                        {"{API_PUBLIC_URL}/api/v1/integrations/google/callback"}
                      </span>
                      .
                    </p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <FieldInput
                        id="google-client-id"
                        label="Client ID"
                        value={form.googleClientId}
                        onChange={(value) =>
                          setForm((prev) => ({
                            ...prev,
                            googleClientId: value,
                          }))
                        }
                        placeholder="xxxxx.apps.googleusercontent.com"
                      />
                      <FieldInput
                        id="google-client-secret"
                        label="Client Secret"
                        type="password"
                        value={form.googleClientSecret}
                        onChange={(value) =>
                          setForm((prev) => ({
                            ...prev,
                            googleClientSecret: value,
                          }))
                        }
                        placeholder="GOCSPX-…"
                      />
                    </div>
                  </div>
                ) : null}
                <div className="rounded-xl border border-border bg-surface/40 p-4">
                  <p className="text-sm font-semibold text-navy">
                    What companies can import
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Turn on the spreadsheet imports this connector unlocks for
                    company workspaces.
                  </p>
                  <div className="mt-3 space-y-2">
                    {csvImportTargetOptions.map((option) => {
                      const checked = form.importTargets.includes(option.value);
                      return (
                        <label
                          key={option.value}
                          className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-white px-3 py-2.5 hover:bg-surface/60"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleImportTarget(option.value)}
                            className="mt-1 h-4 w-4 rounded border-border text-primary focus:ring-primary/30"
                          />
                          <span>
                            <span className="block text-sm font-semibold text-navy">
                              {option.label}
                            </span>
                            <span className="block text-xs text-muted">
                              {option.description}
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : null}

            <div>
              <FieldLabel>Plan access</FieldLabel>
              <div className="mt-2 flex flex-wrap gap-2">
                {planOptions.map((plan) => {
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
              <p className="mt-2 text-xs text-muted">
                Leave plan boxes unchecked to show on all plans.
              </p>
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
