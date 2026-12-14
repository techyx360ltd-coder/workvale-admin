"use client";

import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import {
  FieldInput,
  FieldTextarea,
} from "@/components/companies/form-fields";
import { CloseIcon } from "@/components/icons";
import { CustomSelect } from "@/components/ui/custom-select";
import { RowActionsMenu } from "@/components/ui/row-actions-menu";
import { TablePagination } from "@/components/ui/table-pagination";
import {
  addSupportTicketNote,
  createSupportTicket,
  downloadSupportAttachment,
  listDirectoryUsers,
  listOrganisations,
  listSupportTickets,
  markSupportTicketNotificationsRead,
  updateSupportTicket,
  type ApiDirectoryUser,
  type ApiOrganisation,
  type ApiSupportTicketStats,
} from "@/lib/api";
import {
  mapApiSupportTicket,
  supportCategoryOptions,
  supportPriorityOptions,
  supportQuickTabs,
  supportStatusOptions,
  supportTypeOptions,
  toApiSupportTicketCategory,
  toApiSupportTicketPriority,
  toApiSupportTicketStatus,
  toApiSupportTicketType,
  type SupportQuickTab,
  type SupportTicketCategory,
  type SupportTicketPriority,
  type SupportTicketRecord,
  type SupportTicketStatus,
  type SupportTicketType,
} from "@/lib/demo-support-complaints";
import { useSupportTicketStats } from "@/components/dashboard/support-ticket-stats-provider";
import { emitSupportTicketsStats } from "@/lib/support-tickets-stats-events";
import { toast } from "@/lib/toast";

type ConfirmAction = "resolve" | "close" | "reopen" | null;

type CreateForm = {
  type: SupportTicketType;
  subject: string;
  description: string;
  priority: SupportTicketPriority;
  category: SupportTicketCategory;
  companyId: string;
  requesterName: string;
  requesterEmail: string;
  assigneeUserId: string;
};

const emptyCreateForm: CreateForm = {
  type: "Support",
  subject: "",
  description: "",
  priority: "Medium",
  category: "Billing",
  companyId: "",
  requesterName: "",
  requesterEmail: "",
  assigneeUserId: "",
};

const openStatuses = new Set<SupportTicketStatus>([
  "Open",
  "In progress",
  "Waiting on company",
]);

function StatusPill({ status }: { status: SupportTicketStatus }) {
  const styles: Record<SupportTicketStatus, string> = {
    Open: "bg-[#e8f4ff] text-[#1769ad]",
    "In progress": "bg-[#fff4e5] text-warning",
    "Waiting on company": "bg-[#eef2ff] text-[#3b5bdb]",
    Resolved: "bg-[#e8f9ea] text-primary",
    Closed: "bg-surface text-muted",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function PriorityPill({ priority }: { priority: SupportTicketPriority }) {
  const styles: Record<SupportTicketPriority, string> = {
    Low: "bg-surface text-muted",
    Medium: "bg-[#e8f4ff] text-[#1769ad]",
    High: "bg-[#fff4e5] text-warning",
    Urgent: "bg-[#fdecee] text-danger",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[priority]}`}
    >
      {priority}
    </span>
  );
}

function TypePill({ type }: { type: SupportTicketType }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        type === "Complaint"
          ? "bg-[#fdecee] text-danger"
          : "bg-[#e8f9ea] text-primary"
      }`}
    >
      {type}
    </span>
  );
}

export function SupportComplaintsPage() {
  const { refresh: refreshSupportStats } = useSupportTicketStats();
  const [tickets, setTickets] = useState<SupportTicketRecord[]>([]);
  const [serverStats, setServerStats] = useState<ApiSupportTicketStats | null>(
    null,
  );
  const [organisations, setOrganisations] = useState<ApiOrganisation[]>([]);
  const [assignees, setAssignees] = useState<ApiDirectoryUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [search, setSearch] = useState("");
  const [quickTab, setQuickTab] = useState<SupportQuickTab>("all");
  const [status, setStatus] = useState<SupportTicketStatus | "all">("all");
  const [priority, setPriority] = useState<SupportTicketPriority | "all">(
    "all",
  );
  const [category, setCategory] = useState<SupportTicketCategory | "all">(
    "all",
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState<CreateForm>(emptyCreateForm);
  const [detailTarget, setDetailTarget] = useState<SupportTicketRecord | null>(
    null,
  );
  const [noteDraft, setNoteDraft] = useState("");
  const [noteInternal, setNoteInternal] = useState(true);
  const [noteAttachment, setNoteAttachment] = useState<File | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [confirmTarget, setConfirmTarget] =
    useState<SupportTicketRecord | null>(null);
  const [detailHasUnread, setDetailHasUnread] = useState(false);

  const stats = serverStats ?? {
    total: tickets.length,
    open: tickets.filter((item) => openStatuses.has(item.status)).length,
    inProgress: tickets.filter((item) => item.status === "In progress").length,
    urgent: tickets.filter(
      (item) => item.priority === "Urgent" && openStatuses.has(item.status),
    ).length,
    resolved: tickets.filter((item) => item.status === "Resolved").length,
    unread: 0,
  };

  const companyOptions = useMemo(
    () =>
      organisations.map((org) => ({
        value: org.id,
        label: org.name,
      })),
    [organisations],
  );

  const assigneeOptions = useMemo(
    () => [
      { value: "", label: "Unassigned" },
      ...assignees.map((user) => ({
        value: user.id,
        label:
          [user.firstName, user.lastName].filter(Boolean).join(" ").trim() ||
          user.email,
      })),
    ],
    [assignees],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [ticketsResponse, orgsResponse, usersResponse] = await Promise.all([
        listSupportTickets(),
        listOrganisations(),
        listDirectoryUsers(),
      ]);
      setTickets(ticketsResponse.items.map(mapApiSupportTicket));
      setServerStats(ticketsResponse.stats);
      emitSupportTicketsStats({
        open: ticketsResponse.stats.open,
        unread: ticketsResponse.stats.unread ?? 0,
      });
      setOrganisations(orgsResponse.filter((org) => org.status !== "draft"));
      setAssignees(
        usersResponse.filter(
          (user) => user.isPlatformUser && user.status === "active",
        ),
      );
    } catch (error) {
      toast.error(
        "Could not load tickets",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function refreshTickets() {
    const refreshed = await listSupportTickets();
    setTickets(refreshed.items.map(mapApiSupportTicket));
    setServerStats(refreshed.stats);
    emitSupportTicketsStats({
      open: refreshed.stats.open,
      unread: refreshed.stats.unread ?? 0,
    });
  }

  function replaceTicket(updated: SupportTicketRecord) {
    setTickets((prev) =>
      prev.map((ticket) => (ticket.id === updated.id ? updated : ticket)),
    );
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((item) => {
      if (quickTab === "support" && item.type !== "Support") return false;
      if (quickTab === "complaints" && item.type !== "Complaint") return false;
      if (quickTab === "open" && !openStatuses.has(item.status)) return false;
      if (
        quickTab === "urgent" &&
        !(item.priority === "Urgent" && openStatuses.has(item.status))
      ) {
        return false;
      }
      if (status !== "all" && item.status !== status) return false;
      if (priority !== "all" && item.priority !== priority) return false;
      if (category !== "all" && item.category !== category) return false;

      if (!q) return true;
      return (
        item.reference.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        item.companyName.toLowerCase().includes(q) ||
        item.requesterName.toLowerCase().includes(q) ||
        item.requesterEmail.toLowerCase().includes(q) ||
        (item.assigneeName?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [tickets, search, quickTab, status, priority, category]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    quickTab !== "all" ||
    status !== "all" ||
    priority !== "all" ||
    category !== "all";

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [search, quickTab, status, priority, category, pageSize]);

  useEffect(() => {
    if (!detailTarget) return;
    const latest = tickets.find((item) => item.id === detailTarget.id) ?? null;
    setDetailTarget(latest);
  }, [tickets, detailTarget?.id]);

  useEffect(() => {
    if (!detailTarget) {
      setDetailHasUnread(false);
      return;
    }

    let cancelled = false;
    setDetailHasUnread(true);

    void markSupportTicketNotificationsRead(detailTarget.id)
      .then((result) => {
        if (cancelled) return;
        setDetailHasUnread(false);
        setServerStats((current) => {
          if (!current) return current;
          const next = { ...current, unread: result.unread };
          emitSupportTicketsStats({ open: next.open, unread: next.unread });
          return next;
        });
        void refreshSupportStats();
      })
      .catch(() => {
        if (!cancelled) setDetailHasUnread(false);
      });

    return () => {
      cancelled = true;
    };
  }, [detailTarget?.id, refreshSupportStats]);

  function clearFilters() {
    setSearch("");
    setQuickTab("all");
    setStatus("all");
    setPriority("all");
    setCategory("all");
    setPage(1);
  }

  function openCreate() {
    setCreateForm(emptyCreateForm);
    setCreateOpen(true);
  }

  async function submitCreate(event: FormEvent) {
    event.preventDefault();
    if (
      !createForm.subject.trim() ||
      !createForm.description.trim() ||
      !createForm.companyId ||
      !createForm.requesterName.trim() ||
      !createForm.requesterEmail.trim()
    ) {
      toast.error(
        "Missing details",
        "Subject, description, company, and requester details are required.",
      );
      return;
    }

    setSaving(true);
    try {
      const created = await createSupportTicket({
        type: toApiSupportTicketType(createForm.type),
        subject: createForm.subject.trim(),
        description: createForm.description.trim(),
        priority: toApiSupportTicketPriority(createForm.priority),
        category: toApiSupportTicketCategory(createForm.category),
        organisationId: createForm.companyId,
        requesterName: createForm.requesterName.trim(),
        requesterEmail: createForm.requesterEmail.trim().toLowerCase(),
        assigneeUserId: createForm.assigneeUserId || undefined,
      });
      toast.success("Ticket logged", created.reference);
      setCreateOpen(false);
      setCreateForm(emptyCreateForm);
      await refreshTickets();
    } catch (error) {
      toast.error(
        "Create failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function addNote(event: FormEvent) {
    event.preventDefault();
    if (!detailTarget) return;
    if (!noteDraft.trim() && !noteAttachment) {
      toast.error(
        "Note required",
        "Write a note or attach a file before saving.",
      );
      return;
    }

    setSaving(true);
    try {
      const updated = await addSupportTicketNote(detailTarget.id, {
        body: noteDraft.trim(),
        internal: noteInternal,
        attachment: noteAttachment,
      });
      replaceTicket(mapApiSupportTicket(updated));
      setNoteDraft("");
      setNoteInternal(true);
      setNoteAttachment(null);
      toast.success("Note added", detailTarget.reference);
      await refreshTickets();
    } catch (error) {
      toast.error(
        "Note failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function setTicketStatus(
    ticket: SupportTicketRecord,
    nextStatus: SupportTicketStatus,
  ) {
    const updated = await updateSupportTicket(ticket.id, {
      status: toApiSupportTicketStatus(nextStatus),
    });
    replaceTicket(mapApiSupportTicket(updated));
    toast.success(`Marked ${nextStatus.toLowerCase()}`, ticket.reference);
    await refreshTickets();
  }

  async function setTicketAssignee(
    ticket: SupportTicketRecord,
    assigneeUserId: string,
  ) {
    const updated = await updateSupportTicket(ticket.id, {
      assigneeUserId: assigneeUserId || null,
    });
    replaceTicket(mapApiSupportTicket(updated));
    toast.success(
      assigneeUserId ? "Ticket assigned" : "Ticket unassigned",
      ticket.reference,
    );
    await refreshTickets();
  }

  async function applyConfirm() {
    if (!confirmAction || !confirmTarget) return;
    const nextStatus: SupportTicketStatus =
      confirmAction === "resolve"
        ? "Resolved"
        : confirmAction === "close"
          ? "Closed"
          : "Open";

    setConfirming(true);
    try {
      await setTicketStatus(confirmTarget, nextStatus);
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
            Support & Complaints
          </h1>
          <p className="mt-1.5 text-sm text-muted sm:text-base">
            Triage company support requests and complaints across billing,
            access, verification, and account issues.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="shrink-0 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          + Log ticket
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Unread for you"
          value={stats.unread ?? 0}
          hint="New support alerts not opened yet"
          hintTone="warning"
        />
        <StatCard
          label="Open queue"
          value={stats.open}
          hint="Needs attention or follow-up"
          hintTone="info"
        />
        <StatCard
          label="In progress"
          value={stats.inProgress}
          hint="Assigned and actively worked"
        />
        <StatCard
          label="Urgent open"
          value={stats.urgent}
          hint="Highest priority unresolved"
          hintTone="warning"
        />
        <StatCard
          label="Resolved"
          value={stats.resolved}
          hint="Ready for company confirmation"
          hintTone="success"
        />
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold text-navy">Ticket queue</h2>
          <p className="mt-1 text-sm text-muted">
            Track support cases and formal complaints from Workvale companies.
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
                placeholder="Search by reference, company, subject or requester..."
                className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
              />
            </label>

            <div className="flex min-w-0 flex-wrap items-center gap-2 xl:justify-end">
              {supportQuickTabs.map((tab) => (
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

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:max-w-3xl">
            <CustomSelect
              label="Status"
              value={status}
              onChange={(value) =>
                setStatus(value as SupportTicketStatus | "all")
              }
              options={[
                { value: "all", label: "All statuses" },
                ...supportStatusOptions.map((option) => ({
                  value: option,
                  label: option,
                })),
              ]}
            />
            <CustomSelect
              label="Priority"
              value={priority}
              onChange={(value) =>
                setPriority(value as SupportTicketPriority | "all")
              }
              options={[
                { value: "all", label: "All priorities" },
                ...supportPriorityOptions.map((option) => ({
                  value: option,
                  label: option,
                })),
              ]}
            />
            <CustomSelect
              label="Category"
              value={category}
              onChange={(value) =>
                setCategory(value as SupportTicketCategory | "all")
              }
              options={[
                { value: "all", label: "All categories" },
                ...supportCategoryOptions.map((option) => ({
                  value: option,
                  label: option,
                })),
              ]}
            />
          </div>
        </div>

        {loading ? (
          <div className="px-6 py-16 text-center text-sm text-muted">
            Loading tickets…
          </div>
        ) : tickets.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <h3 className="text-lg font-semibold text-navy">No tickets yet</h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted">
              Log a support request or complaint to start the company queue.
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="mt-5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
            >
              Log ticket
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-16 text-center text-sm text-muted">
            No tickets match these filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-border bg-surface/70 text-xs tracking-wide text-muted uppercase">
                <tr>
                  <th className="px-5 py-3 font-semibold">Ticket</th>
                  <th className="px-5 py-3 font-semibold">Company</th>
                  <th className="px-5 py-3 font-semibold">Type</th>
                  <th className="px-5 py-3 font-semibold">Priority</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Assignee</th>
                  <th className="px-5 py-3 font-semibold">Updated</th>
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
                        onClick={() => {
                          setDetailTarget(item);
                          setNoteDraft("");
                          setNoteInternal(true);
                        }}
                        className="block max-w-[22rem] text-left"
                      >
                        <p className="whitespace-nowrap font-semibold text-navy hover:text-primary">
                          {item.reference}
                        </p>
                        <p
                          className="mt-1 truncate text-xs text-muted"
                          title={item.subject}
                        >
                          {item.subject}
                        </p>
                      </button>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap align-top">
                      <div className="flex items-center gap-3">
                        <span
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
                          style={{ backgroundColor: item.companyAccent }}
                        >
                          {item.companyInitials}
                        </span>
                        <Link
                          href={`/companies/${item.companyId}`}
                          className="font-semibold text-navy hover:text-primary"
                        >
                          {item.companyName}
                        </Link>
                      </div>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap align-top">
                      <TypePill type={item.type} />
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap align-top">
                      <PriorityPill priority={item.priority} />
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap align-top">
                      <StatusPill status={item.status} />
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap align-top text-muted">
                      {item.assigneeName ?? "Unassigned"}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap align-top text-muted">
                      {item.updatedAt}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap align-top">
                      <RowActionsMenu
                        aria-label={`Actions for ${item.reference}`}
                        items={[
                          {
                            label: "View details",
                            onClick: () => {
                              setDetailTarget(item);
                              setNoteDraft("");
                              setNoteInternal(true);
                            },
                          },
                          ...(item.status === "Open"
                            ? [
                                {
                                  label: "Mark in progress",
                                  onClick: () => {
                                    void setTicketStatus(
                                      item,
                                      "In progress",
                                    ).catch((error) =>
                                      toast.error(
                                        "Action failed",
                                        error instanceof Error
                                          ? error.message
                                          : "Please try again.",
                                      ),
                                    );
                                  },
                                },
                              ]
                            : []),
                          ...(item.status !== "Resolved" &&
                          item.status !== "Closed"
                            ? [
                                {
                                  label: "Resolve",
                                  onClick: () => {
                                    setConfirmTarget(item);
                                    setConfirmAction("resolve");
                                  },
                                  separatorBefore: true,
                                },
                                {
                                  label: "Close",
                                  onClick: () => {
                                    setConfirmTarget(item);
                                    setConfirmAction("close");
                                  },
                                  tone: "warning" as const,
                                },
                              ]
                            : []),
                          ...(item.status === "Resolved" ||
                          item.status === "Closed"
                            ? [
                                {
                                  label: "Reopen",
                                  onClick: () => {
                                    setConfirmTarget(item);
                                    setConfirmAction("reopen");
                                  },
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
        )}

        <TablePagination
          page={currentPage}
          pageSize={pageSize}
          totalItems={filtered.length}
          itemLabel="tickets"
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </section>

      {createOpen ? (
        <Modal title="Log support ticket" onClose={() => setCreateOpen(false)}>
          <form onSubmit={submitCreate} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <CustomSelect
                label="Type"
                value={createForm.type}
                onChange={(value) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    type: value as SupportTicketType,
                  }))
                }
                options={supportTypeOptions.map((option) => ({
                  value: option,
                  label: option,
                }))}
              />
              <CustomSelect
                label="Priority"
                value={createForm.priority}
                onChange={(value) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    priority: value as SupportTicketPriority,
                  }))
                }
                options={supportPriorityOptions.map((option) => ({
                  value: option,
                  label: option,
                }))}
              />
            </div>

            <FieldInput
              id="ticketSubject"
              label="Subject"
              required
              value={createForm.subject}
              onChange={(value) =>
                setCreateForm((prev) => ({ ...prev, subject: value }))
              }
              placeholder="Short summary of the issue"
            />
            <FieldTextarea
              id="ticketDescription"
              label="Description"
              required
              value={createForm.description}
              onChange={(value) =>
                setCreateForm((prev) => ({ ...prev, description: value }))
              }
              placeholder="What happened, who reported it, and any urgency notes"
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <CustomSelect
                label="Category"
                value={createForm.category}
                onChange={(value) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    category: value as SupportTicketCategory,
                  }))
                }
                options={supportCategoryOptions.map((option) => ({
                  value: option,
                  label: option,
                }))}
              />
              <CustomSelect
                label="Company"
                value={createForm.companyId}
                onChange={(value) =>
                  setCreateForm((prev) => ({ ...prev, companyId: value }))
                }
                options={companyOptions}
                placeholder="Select a company…"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <FieldInput
                id="requesterName"
                label="Requester name"
                required
                value={createForm.requesterName}
                onChange={(value) =>
                  setCreateForm((prev) => ({ ...prev, requesterName: value }))
                }
                placeholder="Contact person"
              />
              <FieldInput
                id="requesterEmail"
                label="Requester email"
                required
                type="email"
                value={createForm.requesterEmail}
                onChange={(value) =>
                  setCreateForm((prev) => ({ ...prev, requesterEmail: value }))
                }
                placeholder="name@company.com"
              />
            </div>

            <CustomSelect
              label="Assignee"
              value={createForm.assigneeUserId}
              onChange={(value) =>
                setCreateForm((prev) => ({ ...prev, assigneeUserId: value }))
              }
              options={assigneeOptions}
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => setCreateOpen(false)}
                className="rounded-xl border border-border px-4 py-2 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
              >
                {saving ? "Saving…" : "Create ticket"}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {detailTarget ? (
        <Modal
          title={detailTarget.reference}
          titleBadge={
            detailHasUnread ? (
              <span className="inline-flex rounded-full bg-[#fdecee] px-2.5 py-1 text-xs font-semibold text-danger">
                Unread
              </span>
            ) : null
          }
          onClose={() => {
            setDetailTarget(null);
            setNoteDraft("");
            setNoteAttachment(null);
            setNoteInternal(true);
          }}
        >
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              <TypePill type={detailTarget.type} />
              <PriorityPill priority={detailTarget.priority} />
              <StatusPill status={detailTarget.status} />
            </div>

            <div>
              <h3 className="text-lg font-semibold text-navy">
                {detailTarget.subject}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {detailTarget.description}
              </p>
            </div>

            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <DetailRow
                label="Company"
                value={
                  <Link
                    href={`/companies/${detailTarget.companyId}`}
                    className="font-semibold text-primary hover:underline"
                  >
                    {detailTarget.companyName}
                  </Link>
                }
              />
              <DetailRow label="Category" value={detailTarget.category} />
              <DetailRow
                label="Requester"
                value={`${detailTarget.requesterName} · ${detailTarget.requesterEmail}`}
              />
              <DetailRow
                label="Assignee"
                value={detailTarget.assigneeName ?? "Unassigned"}
              />
              <DetailRow label="Created" value={detailTarget.createdAt} />
              <DetailRow label="Updated" value={detailTarget.updatedAt} />
            </dl>

            <div className="grid gap-3 sm:grid-cols-2">
              <CustomSelect
                label="Update status"
                value={detailTarget.status}
                onChange={(value) => {
                  void setTicketStatus(
                    detailTarget,
                    value as SupportTicketStatus,
                  ).catch((error) =>
                    toast.error(
                      "Action failed",
                      error instanceof Error
                        ? error.message
                        : "Please try again.",
                    ),
                  );
                }}
                options={supportStatusOptions.map((option) => ({
                  value: option,
                  label: option,
                }))}
              />
              <CustomSelect
                label="Assignee"
                value={detailTarget.assigneeUserId ?? ""}
                onChange={(value) => {
                  void setTicketAssignee(detailTarget, value).catch((error) =>
                    toast.error(
                      "Action failed",
                      error instanceof Error
                        ? error.message
                        : "Please try again.",
                    ),
                  );
                }}
                options={assigneeOptions}
              />
            </div>

            <div>
              <h4 className="text-sm font-semibold text-navy">Notes</h4>
              {detailTarget.notes.length === 0 ? (
                <p className="mt-2 text-sm text-muted">No notes yet.</p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {detailTarget.notes.map((note) => (
                    <li
                      key={note.id}
                      className="rounded-xl border border-border bg-surface px-3 py-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-navy">
                          {note.authorName}
                          {note.fromCompany ? (
                            <span className="ml-2 text-xs font-semibold text-primary">
                              Company
                            </span>
                          ) : null}
                          {note.internal ? (
                            <span className="ml-2 text-xs font-semibold text-warning">
                              Internal
                            </span>
                          ) : null}
                        </p>
                        <span className="text-xs text-muted">
                          {note.createdAt}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-muted">{note.body}</p>
                      {note.attachment ? (
                        <button
                          type="button"
                          onClick={() => {
                            void downloadSupportAttachment(
                              note.attachment!.downloadPath,
                              note.attachment!.fileName,
                            ).catch((error) =>
                              toast.error(
                                "Download failed",
                                error instanceof Error
                                  ? error.message
                                  : "Please try again.",
                              ),
                            );
                          }}
                          className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                        >
                          {note.attachment.fileName}
                          {note.attachment.fileSize
                            ? ` · ${formatFileSize(note.attachment.fileSize)}`
                            : ""}
                        </button>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <form onSubmit={addNote} className="space-y-3">
              <FieldTextarea
                id="ticketNote"
                label="Add note"
                value={noteDraft}
                onChange={setNoteDraft}
                placeholder="Internal update or reply summary"
              />
              <div>
                <label
                  htmlFor="ticketNoteAttachment"
                  className="mb-1.5 block text-sm font-semibold text-navy"
                >
                  Attachment
                </label>
                <input
                  id="ticketNoteAttachment"
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,.png,.jpg,.jpeg,.webp,.gif"
                  onChange={(event) =>
                    setNoteAttachment(event.target.files?.[0] ?? null)
                  }
                  className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-surface file:px-3 file:py-2 file:text-sm file:font-semibold file:text-navy hover:file:bg-border/40"
                />
                {noteAttachment ? (
                  <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-sm">
                    <span className="truncate text-navy">
                      {noteAttachment.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setNoteAttachment(null)}
                      className="shrink-0 font-semibold text-muted hover:text-navy"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <p className="mt-1.5 text-xs text-muted">
                    Optional. PNG, JPEG, WebP, or GIF up to 5MB.
                  </p>
                )}
              </div>
              <label className="flex items-center gap-2 text-sm text-navy">
                <input
                  type="checkbox"
                  checked={noteInternal}
                  onChange={(event) => setNoteInternal(event.target.checked)}
                  className="h-4 w-4 rounded border-border text-primary focus:ring-primary/30"
                />
                Internal note (not visible to company)
              </label>
              <div className="flex justify-end">
                <button
                  type="submit"
                disabled={saving}
                className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
              >
                {saving ? "Saving…" : "Save note"}
                </button>
              </div>
            </form>
          </div>
        </Modal>
      ) : null}

      {confirmAction && confirmTarget ? (
        <ConfirmModal
          heading={
            confirmAction === "resolve"
              ? "Resolve ticket?"
              : confirmAction === "close"
                ? "Close ticket?"
                : "Reopen ticket?"
          }
          body={
            confirmAction === "resolve"
              ? `Mark ${confirmTarget.reference} as resolved.`
              : confirmAction === "close"
                ? `Close ${confirmTarget.reference} without further follow-up.`
                : `Reopen ${confirmTarget.reference} and return it to the open queue.`
          }
          confirmLabel={
            confirmAction === "resolve"
              ? "Resolve"
              : confirmAction === "close"
                ? "Close"
                : "Reopen"
          }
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
  hintTone?: "muted" | "success" | "info" | "warning";
}) {
  const hintClass =
    hintTone === "success"
      ? "text-primary"
      : hintTone === "info"
        ? "text-[#1769ad]"
        : hintTone === "warning"
          ? "text-warning"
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

function Modal({
  title,
  titleBadge,
  onClose,
  children,
}: {
  title: string;
  titleBadge?: ReactNode;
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
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold text-navy">{title}</h3>
            {titleBadge}
          </div>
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
  heading,
  body,
  confirmLabel,
  confirming,
  onCancel,
  onConfirm,
}: {
  heading: string;
  body: string;
  confirmLabel: string;
  confirming: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy/40 p-4 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-[0_24px_60px_rgba(5,28,61,0.18)]"
      >
        <h3 className="text-lg font-semibold text-navy">{heading}</h3>
        <p className="mt-2 text-sm text-muted">{body}</p>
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
            className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
          >
            {confirming ? "Working…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-1 font-medium text-navy">{value}</dd>
    </div>
  );
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
