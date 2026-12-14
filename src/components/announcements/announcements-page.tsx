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
import { TablePagination } from "@/components/ui/table-pagination";
import {
  archivePlatformAnnouncement,
  createPlatformAnnouncement,
  deletePlatformAnnouncement,
  listOrganisations,
  listPlatformAnnouncements,
  publishPlatformAnnouncement,
  updatePlatformAnnouncement,
  type ApiAnnouncementStats,
  type ApiOrganisation,
} from "@/lib/api";
import {
  announcementAudienceOptions,
  announcementChannelOptions,
  announcementPriorityOptions,
  announcementQuickTabs,
  announcementStatusOptions,
  formatAnnouncementAudience,
  mapApiAnnouncement,
  toApiAnnouncementAudience,
  toApiAnnouncementChannel,
  toApiAnnouncementPriority,
  toApiAnnouncementStatus,
  type AnnouncementAudience,
  type AnnouncementChannel,
  type AnnouncementPriority,
  type AnnouncementQuickTab,
  type AnnouncementRecord,
  type AnnouncementStatus,
} from "@/lib/demo-announcements";
import { toast } from "@/lib/toast";

type ConfirmAction = "publish" | "archive" | "delete" | null;

type EditorForm = {
  title: string;
  summary: string;
  body: string;
  status: AnnouncementStatus;
  priority: AnnouncementPriority;
  audience: AnnouncementAudience;
  targetCompanyId: string;
  channel: AnnouncementChannel;
  publishAtIso: string;
  expiresAtIso: string;
};

const emptyForm: EditorForm = {
  title: "",
  summary: "",
  body: "",
  status: "Draft",
  priority: "Info",
  audience: "All companies",
  targetCompanyId: "",
  channel: "In-app",
  publishAtIso: "",
  expiresAtIso: "",
};

function toDatetimeLocalValue(iso: string | null) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function fromDatetimeLocalValue(value: string) {
  if (!value.trim()) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

function StatusPill({ status }: { status: AnnouncementStatus }) {
  const styles: Record<AnnouncementStatus, string> = {
    Draft: "bg-surface text-muted",
    Scheduled: "bg-[#e8f4ff] text-[#1769ad]",
    Published: "bg-[#e8f9ea] text-primary",
    Archived: "bg-[#f3f4f6] text-muted",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function PriorityPill({ priority }: { priority: AnnouncementPriority }) {
  const styles: Record<AnnouncementPriority, string> = {
    Info: "bg-[#e8f4ff] text-[#1769ad]",
    Important: "bg-[#fff4e5] text-warning",
    Critical: "bg-[#fdecee] text-danger",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[priority]}`}
    >
      {priority}
    </span>
  );
}

export function AnnouncementsPage() {
  const [items, setItems] = useState<AnnouncementRecord[]>([]);
  const [serverStats, setServerStats] = useState<ApiAnnouncementStats | null>(
    null,
  );
  const [organisations, setOrganisations] = useState<ApiOrganisation[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [search, setSearch] = useState("");
  const [quickTab, setQuickTab] = useState<AnnouncementQuickTab>("all");
  const [status, setStatus] = useState<AnnouncementStatus | "all">("all");
  const [priority, setPriority] = useState<AnnouncementPriority | "all">(
    "all",
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<AnnouncementRecord | null>(null);
  const [form, setForm] = useState<EditorForm>(emptyForm);
  const [detailTarget, setDetailTarget] = useState<AnnouncementRecord | null>(
    null,
  );
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [confirmTarget, setConfirmTarget] =
    useState<AnnouncementRecord | null>(null);

  const companyOptions = useMemo(
    () =>
      organisations.map((org) => ({
        value: org.id,
        label: org.name,
      })),
    [organisations],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [announcementsResponse, orgsResponse] = await Promise.all([
        listPlatformAnnouncements(),
        listOrganisations(),
      ]);
      setItems(announcementsResponse.items.map(mapApiAnnouncement));
      setServerStats(announcementsResponse.stats);
      setOrganisations(orgsResponse.filter((org) => org.status !== "draft"));
    } catch (error) {
      toast.error(
        "Could not load announcements",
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
        published: serverStats.published,
        scheduled: serverStats.scheduled,
        drafts: serverStats.drafts,
      };
    }
    return {
      total: items.length,
      published: items.filter((item) => item.status === "Published").length,
      scheduled: items.filter((item) => item.status === "Scheduled").length,
      drafts: items.filter((item) => item.status === "Draft").length,
    };
  }, [serverStats, items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    return items.filter((item) => {
      if (quickTab === "published" && item.status !== "Published") return false;
      if (quickTab === "scheduled" && item.status !== "Scheduled") return false;
      if (quickTab === "drafts" && item.status !== "Draft") return false;
      if (quickTab === "archived" && item.status !== "Archived") return false;
      if (status !== "all" && item.status !== status) return false;
      if (priority !== "all" && item.priority !== priority) return false;

      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.body.toLowerCase().includes(q) ||
        item.audience.toLowerCase().includes(q) ||
        (item.targetCompanyName?.toLowerCase().includes(q) ?? false) ||
        item.authorName.toLowerCase().includes(q)
      );
    });
  }, [items, search, quickTab, status, priority]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    quickTab !== "all" ||
    status !== "all" ||
    priority !== "all";

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [search, quickTab, status, priority, pageSize]);

  function clearFilters() {
    setSearch("");
    setQuickTab("all");
    setStatus("all");
    setPriority("all");
    setPage(1);
  }

  function replaceItem(updated: AnnouncementRecord) {
    setItems((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item)),
    );
    setDetailTarget((current) =>
      current?.id === updated.id ? updated : current,
    );
  }

  async function refreshList() {
    const refreshed = await listPlatformAnnouncements();
    setItems(refreshed.items.map(mapApiAnnouncement));
    setServerStats(refreshed.stats);
  }

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setEditorOpen(true);
  }

  function openEdit(item: AnnouncementRecord) {
    setEditing(item);
    setForm({
      title: item.title,
      summary: item.summary,
      body: item.body,
      status: item.status,
      priority: item.priority,
      audience: item.audience,
      targetCompanyId: item.targetCompanyId ?? "",
      channel: item.channel,
      publishAtIso: toDatetimeLocalValue(item.publishAtIso),
      expiresAtIso: toDatetimeLocalValue(item.expiresAtIso),
    });
    setEditorOpen(true);
  }

  async function saveAnnouncement(event: FormEvent) {
    event.preventDefault();
    if (!form.title.trim() || !form.summary.trim() || !form.body.trim()) {
      toast.error(
        "Missing details",
        "Title, summary, and message body are required.",
      );
      return;
    }

    if (
      (form.status === "Scheduled" || form.status === "Published") &&
      !form.publishAtIso.trim()
    ) {
      toast.error(
        "Publish time required",
        "Scheduled and published announcements need a publish time.",
      );
      return;
    }

    if (form.audience === "Custom" && !form.targetCompanyId) {
      toast.error(
        "Company required",
        "Select a specific company for a custom audience.",
      );
      return;
    }

    const payload = {
      title: form.title.trim(),
      summary: form.summary.trim(),
      body: form.body.trim(),
      status: toApiAnnouncementStatus(form.status),
      priority: toApiAnnouncementPriority(form.priority),
      audience: toApiAnnouncementAudience(form.audience),
      targetOrganisationId:
        form.audience === "Custom" ? form.targetCompanyId : undefined,
      channel: toApiAnnouncementChannel(form.channel),
      publishAt: fromDatetimeLocalValue(form.publishAtIso),
      expiresAt: fromDatetimeLocalValue(form.expiresAtIso),
    };

    setSaving(true);
    try {
      if (editing) {
        const updated = await updatePlatformAnnouncement(editing.id, payload);
        replaceItem(mapApiAnnouncement(updated));
        toast.success("Announcement updated", updated.title);
      } else {
        const created = await createPlatformAnnouncement(payload);
        toast.success("Announcement created", created.title);
      }
      setEditorOpen(false);
      setEditing(null);
      setForm(emptyForm);
      await refreshList();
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
    item: AnnouncementRecord,
    action: Exclude<ConfirmAction, null>,
  ) {
    setConfirmTarget(item);
    setConfirmAction(action);
  }

  async function applyConfirm() {
    if (!confirmTarget || !confirmAction) return;

    setConfirming(true);
    try {
      if (confirmAction === "delete") {
        await deletePlatformAnnouncement(confirmTarget.id);
        if (detailTarget?.id === confirmTarget.id) setDetailTarget(null);
        toast.success("Announcement deleted", confirmTarget.title);
      } else if (confirmAction === "publish") {
        const updated = await publishPlatformAnnouncement(confirmTarget.id);
        replaceItem(mapApiAnnouncement(updated));
        toast.success("Announcement published", confirmTarget.title);
      } else {
        const updated = await archivePlatformAnnouncement(confirmTarget.id);
        replaceItem(mapApiAnnouncement(updated));
        toast.success("Announcement archived", confirmTarget.title);
      }
      await refreshList();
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
            Announcements
          </h1>
          <p className="mt-1.5 text-sm text-muted sm:text-base">
            Draft, schedule, and publish platform notices for Workvale
            companies.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="shrink-0 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          + New Announcement
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total"
          value={stats.total}
          hint="All announcements in catalog"
        />
        <StatCard
          label="Published"
          value={stats.published}
          hint="Visible to target audiences"
          hintTone="success"
        />
        <StatCard
          label="Scheduled"
          value={stats.scheduled}
          hint="Waiting for publish time"
          hintTone="info"
        />
        <StatCard
          label="Drafts"
          value={stats.drafts}
          hint="Not yet ready to send"
        />
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold text-navy">
            Announcement library
          </h2>
          <p className="mt-1 text-sm text-muted">
            Manage in-app and email notices shown across company workspaces.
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
                placeholder="Search by title, summary, audience or author..."
                className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
              />
            </label>

            <div className="flex min-w-0 flex-wrap items-center gap-2 xl:justify-end">
              {announcementQuickTabs.map((tab) => (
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

          <div className="grid gap-3 sm:grid-cols-2 lg:max-w-xl">
            <CustomSelect
              label="Status"
              value={status}
              onChange={(value) =>
                setStatus(value as AnnouncementStatus | "all")
              }
              options={[
                { value: "all", label: "All statuses" },
                ...announcementStatusOptions.map((option) => ({
                  value: option,
                  label: option,
                })),
              ]}
            />
            <CustomSelect
              label="Priority"
              value={priority}
              onChange={(value) =>
                setPriority(value as AnnouncementPriority | "all")
              }
              options={[
                { value: "all", label: "All priorities" },
                ...announcementPriorityOptions.map((option) => ({
                  value: option,
                  label: option,
                })),
              ]}
            />
          </div>
        </div>

        {loading ? (
          <div className="px-6 py-16 text-center text-sm text-muted">
            Loading announcements…
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            title="No announcements yet."
            description="Create your first platform notice to keep companies informed about maintenance, billing, and product updates."
            actionLabel="New Announcement"
            onAction={openCreate}
          />
        ) : filtered.length === 0 ? (
          <div className="px-6 py-16 text-center text-sm text-muted">
            No announcements match these filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-border bg-surface/70 text-xs tracking-wide text-muted uppercase">
                <tr>
                  <th className="px-5 py-3 font-semibold">Announcement</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Priority</th>
                  <th className="px-5 py-3 font-semibold">Audience</th>
                  <th className="px-5 py-3 font-semibold">Channel</th>
                  <th className="px-5 py-3 font-semibold">Publish</th>
                  <th className="px-5 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-border last:border-b-0"
                  >
                    <td className="px-5 py-4 align-top">
                      <button
                        type="button"
                        onClick={() => setDetailTarget(item)}
                        className="text-left"
                      >
                        <p className="font-semibold text-navy hover:text-primary">
                          {item.title}
                        </p>
                        <p className="mt-1 max-w-md text-xs text-muted line-clamp-2">
                          {item.summary}
                        </p>
                      </button>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap align-top">
                      <StatusPill status={item.status} />
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap align-top">
                      <PriorityPill priority={item.priority} />
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap align-top text-muted">
                      {item.audience === "Custom" ? (
                        <span className="inline-flex flex-col">
                          <span className="font-medium text-navy">Custom</span>
                          <span className="text-xs">
                            {item.targetCompanyName ?? "Specific company"}
                          </span>
                        </span>
                      ) : (
                        formatAnnouncementAudience(item)
                      )}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap align-top text-muted">
                      {item.channel}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap align-top text-muted">
                      {item.publishAt ?? "—"}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap align-top">
                      <RowActionsMenu
                        aria-label={`Actions for ${item.title}`}
                        items={[
                          {
                            label: "View details",
                            onClick: () => setDetailTarget(item),
                          },
                          {
                            label: "Edit",
                            onClick: () => openEdit(item),
                          },
                          ...(item.status !== "Published"
                            ? [
                                {
                                  label: "Publish now",
                                  onClick: () =>
                                    requestConfirm(item, "publish"),
                                },
                              ]
                            : []),
                          ...(item.status !== "Archived"
                            ? [
                                {
                                  label: "Archive",
                                  onClick: () =>
                                    requestConfirm(item, "archive"),
                                  tone: "warning" as const,
                                  separatorBefore: true,
                                },
                              ]
                            : []),
                          {
                            label: "Delete",
                            onClick: () => requestConfirm(item, "delete"),
                            tone: "danger" as const,
                            separatorBefore: item.status === "Archived",
                          },
                        ]}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <TablePagination
          page={currentPage}
          pageSize={pageSize}
          totalItems={filtered.length}
          itemLabel="announcements"
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </section>

      {editorOpen ? (
        <Modal
          title={editing ? "Edit announcement" : "New announcement"}
          onClose={() => {
            if (saving) return;
            setEditorOpen(false);
            setEditing(null);
            setForm(emptyForm);
          }}
        >
          <form onSubmit={saveAnnouncement} className="space-y-4">
            <FieldInput
              id="announcementTitle"
              label="Title"
              required
              value={form.title}
              onChange={(value) => setForm((prev) => ({ ...prev, title: value }))}
              placeholder="e.g. Scheduled maintenance — Sunday 21 Dec"
            />
            <FieldInput
              id="announcementSummary"
              label="Summary"
              required
              value={form.summary}
              onChange={(value) =>
                setForm((prev) => ({ ...prev, summary: value }))
              }
              placeholder="One-line preview shown in lists and banners"
            />
            <FieldTextarea
              id="announcementBody"
              label="Message body"
              required
              value={form.body}
              onChange={(value) => setForm((prev) => ({ ...prev, body: value }))}
              placeholder="Full announcement copy for company admins"
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <CustomSelect
                label="Status"
                value={form.status}
                onChange={(value) =>
                  setForm((prev) => ({
                    ...prev,
                    status: value as AnnouncementStatus,
                  }))
                }
                options={announcementStatusOptions.map((option) => ({
                  value: option,
                  label: option,
                }))}
              />
              <CustomSelect
                label="Priority"
                value={form.priority}
                onChange={(value) =>
                  setForm((prev) => ({
                    ...prev,
                    priority: value as AnnouncementPriority,
                  }))
                }
                options={announcementPriorityOptions.map((option) => ({
                  value: option,
                  label: option,
                }))}
              />
              <CustomSelect
                label="Audience"
                value={form.audience}
                onChange={(value) =>
                  setForm((prev) => ({
                    ...prev,
                    audience: value as AnnouncementAudience,
                    targetCompanyId:
                      value === "Custom" ? prev.targetCompanyId : "",
                  }))
                }
                options={announcementAudienceOptions.map((option) => ({
                  value: option,
                  label: option,
                }))}
              />
              <CustomSelect
                label="Channel"
                value={form.channel}
                onChange={(value) =>
                  setForm((prev) => ({
                    ...prev,
                    channel: value as AnnouncementChannel,
                  }))
                }
                options={announcementChannelOptions.map((option) => ({
                  value: option,
                  label: option,
                }))}
              />
            </div>

            {form.audience === "Custom" ? (
              <CustomSelect
                label="Target company"
                value={form.targetCompanyId}
                onChange={(value) =>
                  setForm((prev) => ({ ...prev, targetCompanyId: value }))
                }
                options={companyOptions}
                placeholder="Select a company…"
              />
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="publishAt">Publish at</FieldLabel>
                <input
                  id="publishAt"
                  type="datetime-local"
                  value={form.publishAtIso}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      publishAtIso: event.target.value,
                    }))
                  }
                  className="h-11 w-full rounded-xl border border-border bg-white px-3 text-sm text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
              </div>
              <div>
                <FieldLabel htmlFor="expiresAt">Expires at</FieldLabel>
                <input
                  id="expiresAt"
                  type="datetime-local"
                  value={form.expiresAtIso}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      expiresAtIso: event.target.value,
                    }))
                  }
                  className="h-11 w-full rounded-xl border border-border bg-white px-3 text-sm text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setEditorOpen(false);
                  setEditing(null);
                  setForm(emptyForm);
                }}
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
                    : "Create Announcement"}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {detailTarget ? (
        <Modal
          title="Announcement detail"
          onClose={() => setDetailTarget(null)}
        >
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <StatusPill status={detailTarget.status} />
              <PriorityPill priority={detailTarget.priority} />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-navy">
                {detailTarget.title}
              </h3>
              <p className="mt-1 text-sm text-muted">{detailTarget.summary}</p>
            </div>
            <p className="rounded-xl bg-surface px-4 py-3 text-sm leading-relaxed text-navy">
              {detailTarget.body}
            </p>
            <dl className="space-y-3 text-sm">
              <DetailRow
                label="Audience"
                value={
                  detailTarget.audience === "Custom"
                    ? `Custom · ${detailTarget.targetCompanyName ?? "Specific company"}`
                    : detailTarget.audience
                }
              />
              <DetailRow label="Channel" value={detailTarget.channel} />
              <DetailRow label="Author" value={detailTarget.authorName} />
              <DetailRow
                label="Publish"
                value={detailTarget.publishAt ?? "—"}
              />
              <DetailRow
                label="Expires"
                value={detailTarget.expiresAt ?? "—"}
              />
              <DetailRow label="Updated" value={detailTarget.updatedAt} />
            </dl>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setDetailTarget(null);
                  openEdit(detailTarget);
                }}
                className="rounded-xl border border-border px-4 py-2 text-sm font-semibold text-navy hover:bg-surface"
              >
                Edit
              </button>
              {detailTarget.status !== "Published" ? (
                <button
                  type="button"
                  onClick={() => {
                    setDetailTarget(null);
                    requestConfirm(detailTarget, "publish");
                  }}
                  className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover"
                >
                  Publish now
                </button>
              ) : null}
            </div>
          </div>
        </Modal>
      ) : null}

      {confirmAction && confirmTarget ? (
        <ConfirmModal
          action={confirmAction}
          title={confirmTarget.title}
          confirming={confirming}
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
  title,
  confirming,
  onCancel,
  onConfirm,
}: {
  action: Exclude<ConfirmAction, null>;
  title: string;
  confirming: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const copy =
    action === "delete"
      ? {
          heading: "Delete announcement?",
          body: `“${title}” will be permanently removed from the library.`,
          confirm: "Delete",
          danger: true,
        }
      : action === "publish"
        ? {
            heading: "Publish announcement?",
            body: `“${title}” will be marked as published for its target audience.`,
            confirm: "Publish",
            danger: false,
          }
        : {
            heading: "Archive announcement?",
            body: `“${title}” will move to archived and stop appearing as an active notice.`,
            confirm: "Archive",
            danger: false,
          };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy/40 p-4 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-[0_24px_60px_rgba(5,28,61,0.18)]"
      >
        <h3 className="text-lg font-semibold text-navy">{copy.heading}</h3>
        <p className="mt-2 text-sm text-muted">{copy.body}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            disabled={confirming}
            onClick={onCancel}
            className="rounded-xl border border-border px-4 py-2 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={confirming}
            onClick={onConfirm}
            className={`rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 ${
              copy.danger
                ? "bg-danger hover:bg-[#e0352b]"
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

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[110px_1fr] sm:gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="font-medium text-navy">{value}</dd>
    </div>
  );
}
