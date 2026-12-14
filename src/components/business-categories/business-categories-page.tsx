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
import { FieldInput, FieldTextarea } from "@/components/companies/form-fields";
import { CustomSelect } from "@/components/ui/custom-select";
import { RowActionsMenu } from "@/components/ui/row-actions-menu";
import { TablePagination } from "@/components/ui/table-pagination";
import {
  createBusinessCategory,
  deleteBusinessCategory,
  listBusinessCategories,
  updateBusinessCategory,
  type ApiBusinessCategory,
} from "@/lib/api";
import {
  categoryQuickTabs,
  type BusinessCategory,
  type CategoryQuickTab,
  type CategoryStatus,
} from "@/lib/demo-business-categories";
import { toast } from "@/lib/toast";

type ConfirmAction = "deactivate" | "activate" | "delete" | null;

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function mapCategory(category: ApiBusinessCategory): BusinessCategory {
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description?.trim() || "No description provided.",
    companiesCount: category.companiesCount,
    status: category.status === "active" ? "Active" : "Inactive",
    createdAt: formatDate(category.createdAt),
    createdAtIso: category.createdAt.slice(0, 10),
    updatedAt: formatDate(category.updatedAt),
  };
}

function StatusPill({ status }: { status: CategoryStatus }) {
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
        status === "Active"
          ? "bg-[#e8f9ea] text-primary"
          : "bg-surface text-muted"
      }`}
    >
      {status}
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

export function BusinessCategoriesPage() {
  const [categories, setCategories] = useState<BusinessCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [search, setSearch] = useState("");
  const [quickTab, setQuickTab] = useState<CategoryQuickTab>("all");
  const [status, setStatus] = useState<CategoryStatus | "all">("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<BusinessCategory | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [confirmTarget, setConfirmTarget] = useState<BusinessCategory | null>(
    null,
  );

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listBusinessCategories();
      setCategories(data.map(mapCategory));
    } catch (error) {
      toast.error(
        "Could not load categories",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const stats = useMemo(() => {
    const active = categories.filter((c) => c.status === "Active").length;
    const inactive = categories.filter((c) => c.status === "Inactive").length;
    const assigned = categories.reduce((sum, c) => sum + c.companiesCount, 0);
    return {
      total: categories.length,
      active,
      inactive,
      assigned,
    };
  }, [categories]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories.filter((category) => {
      if (quickTab === "active" && category.status !== "Active") return false;
      if (quickTab === "inactive" && category.status !== "Inactive") return false;
      if (status !== "all" && category.status !== status) return false;
      if (!q) return true;
      return (
        category.name.toLowerCase().includes(q) ||
        category.slug.toLowerCase().includes(q) ||
        category.description.toLowerCase().includes(q)
      );
    });
  }, [categories, search, quickTab, status]);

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
    setName("");
    setDescription("");
    setEditorOpen(true);
  }

  function openEdit(category: BusinessCategory) {
    setEditing(category);
    setName(category.name);
    setDescription(
      category.description === "No description provided."
        ? ""
        : category.description,
    );
    setEditorOpen(true);
  }

  async function saveCategory(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) {
      toast.error("Missing details", "Category name is required.");
      return;
    }

    const nextSlug = slugify(name);
    if (!nextSlug) {
      toast.error("Invalid name", "Category name must produce a valid slug.");
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        const updated = await updateBusinessCategory(editing.id, {
          name: name.trim(),
          slug: nextSlug,
          description: description.trim() || null,
        });
        setCategories((prev) =>
          prev.map((category) =>
            category.id === editing.id ? mapCategory(updated) : category,
          ),
        );
        toast.success("Category updated", updated.name);
      } else {
        const created = await createBusinessCategory({
          name: name.trim(),
          slug: nextSlug,
          description: description.trim() || undefined,
          status: "active",
        });
        setCategories((prev) => [mapCategory(created), ...prev]);
        toast.success("Category created", created.name);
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

  function requestConfirm(category: BusinessCategory, action: ConfirmAction) {
    setConfirmTarget(category);
    setConfirmAction(action);
  }

  async function applyConfirm() {
    if (!confirmTarget || !confirmAction) return;

    setConfirming(true);
    try {
      if (confirmAction === "delete") {
        await deleteBusinessCategory(confirmTarget.id);
        setCategories((prev) =>
          prev.filter((category) => category.id !== confirmTarget.id),
        );
        toast.success("Category deleted", confirmTarget.name);
      } else {
        const nextStatus = confirmAction === "activate" ? "active" : "inactive";
        const updated = await updateBusinessCategory(confirmTarget.id, {
          status: nextStatus,
        });
        setCategories((prev) =>
          prev.map((category) =>
            category.id === confirmTarget.id ? mapCategory(updated) : category,
          ),
        );
        toast.success(
          nextStatus === "active"
            ? "Category activated"
            : "Category deactivated",
          confirmTarget.name,
        );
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
            Business Categories
          </h1>
          <p className="mt-1.5 text-sm text-muted sm:text-base">
            Manage the industry categories companies can select when registering
            on Workvale.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="shrink-0 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          + Add Category
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Categories"
          value={stats.total}
          hint="All platform categories"
        />
        <StatCard
          label="Active Categories"
          value={stats.active}
          hint="Available for company registration"
          hintTone="success"
        />
        <StatCard
          label="Inactive Categories"
          value={stats.inactive}
          hint="Hidden from new registrations"
        />
        <StatCard
          label="Companies Assigned"
          value={stats.assigned}
          hint="Companies using a category"
        />
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold text-navy">All Categories</h2>
          <p className="mt-1 text-sm text-muted">
            These categories appear during company onboarding and help classify
            registered businesses on the platform.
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
                placeholder="Search by category name, slug or description..."
                className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
              />
            </label>

            <div className="flex min-w-0 flex-wrap items-center gap-2 xl:justify-end">
              {categoryQuickTabs.map((tab) => (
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
              onChange={(value) => setStatus(value as CategoryStatus | "all")}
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
            Loading categories…
          </div>
        ) : categories.length === 0 ? (
          <EmptyState
            title="No business categories yet."
            description="Create categories so companies can be classified during registration."
            actionLabel="Add Category"
            onAction={openCreate}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No categories match your search."
            description="Try another name or clear your filters."
            actionLabel="Clear filters"
            onAction={clearFilters}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
                  <tr>
                    <th className="px-5 py-3 font-medium">Category</th>
                    <th className="px-5 py-3 font-medium">Slug</th>
                    <th className="px-5 py-3 font-medium">Companies</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium">Updated</th>
                    <th className="px-5 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((category) => (
                    <tr
                      key={category.id}
                      className="border-t border-border align-top"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-navy">{category.name}</p>
                        <p className="mt-0.5 max-w-md text-xs text-muted">
                          {category.description}
                        </p>
                      </td>
                      <td className="px-5 py-4 font-medium text-muted">
                        {category.slug}
                      </td>
                      <td className="px-5 py-4 font-medium text-navy">
                        {category.companiesCount.toLocaleString()}
                      </td>
                      <td className="px-5 py-4">
                        <StatusPill status={category.status} />
                      </td>
                      <td className="px-5 py-4 text-muted">
                        {category.updatedAt}
                      </td>
                      <td className="px-5 py-4">
                        <RowActionsMenu
                          aria-label={`Actions for ${category.name}`}
                          items={[
                            {
                              label: "Edit Category",
                              onClick: () => openEdit(category),
                            },
                            category.status === "Active"
                              ? {
                                  label: "Deactivate",
                                  tone: "warning" as const,
                                  onClick: () =>
                                    requestConfirm(category, "deactivate"),
                                }
                              : {
                                  label: "Activate",
                                  onClick: () =>
                                    requestConfirm(category, "activate"),
                                },
                            {
                              label: "Delete",
                              tone: "danger" as const,
                              separatorBefore: true,
                              onClick: () =>
                                requestConfirm(category, "delete"),
                            },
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
              itemLabel="categories"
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
          title={editing ? "Edit Category" : "Add Category"}
          onClose={() => {
            if (!saving) setEditorOpen(false);
          }}
        >
          <form onSubmit={saveCategory} className="space-y-4">
            <FieldInput
              id="categoryName"
              label="Category Name"
              required
              value={name}
              onChange={setName}
              placeholder="e.g. Facilities Management"
            />
            <FieldTextarea
              id="categoryDescription"
              label="Description"
              value={description}
              onChange={setDescription}
              placeholder="Briefly describe where this category applies"
            />
            <p className="text-xs text-muted">
              Slug preview:{" "}
              <span className="font-semibold text-navy">
                {slugify(name) || "category-slug"}
              </span>
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => setEditorOpen(false)}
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
                  ? "Saving…"
                  : editing
                    ? "Save Changes"
                    : "Create Category"}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {confirmAction && confirmTarget ? (
        <ConfirmModal
          action={confirmAction}
          categoryName={confirmTarget.name}
          busy={confirming}
          onCancel={() => {
            if (confirming) return;
            setConfirmAction(null);
            setConfirmTarget(null);
          }}
          onConfirm={() => {
            void applyConfirm();
          }}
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
      <div className="relative w-full max-w-lg rounded-2xl border border-border bg-white p-6 shadow-[0_20px_50px_rgba(5,28,61,0.2)] animate-soft-scale">
        <h3 className="text-lg font-semibold text-navy">{title}</h3>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

function ConfirmModal({
  action,
  categoryName,
  busy,
  onCancel,
  onConfirm,
}: {
  action: Exclude<ConfirmAction, null>;
  categoryName: string;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const copy = {
    activate: {
      title: "Activate category?",
      body: `Make “${categoryName}” available during company registration again.`,
      confirm: "Activate",
    },
    deactivate: {
      title: "Deactivate category?",
      body: `Hide “${categoryName}” from new company registrations. Existing companies keep their assignment.`,
      confirm: "Deactivate",
    },
    delete: {
      title: "Delete category?",
      body: `Permanently remove “${categoryName}”. Prefer deactivation if companies already use it.`,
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
            disabled={busy}
            onClick={onCancel}
            className="rounded-xl border border-border px-4 py-2 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 ${
              action === "delete"
                ? "bg-danger hover:opacity-90"
                : "bg-primary hover:bg-primary-hover"
            }`}
          >
            {busy ? "Working…" : copy.confirm}
          </button>
        </div>
      </div>
    </div>
  );
}
