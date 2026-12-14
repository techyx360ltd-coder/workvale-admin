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
  FieldTextarea,
} from "@/components/companies/form-fields";
import { CloseIcon } from "@/components/icons";
import { CustomSelect } from "@/components/ui/custom-select";
import { RowActionsMenu } from "@/components/ui/row-actions-menu";
import { TablePagination } from "@/components/ui/table-pagination";
import {
  createInvite,
  createPlatformRole,
  deletePlatformRole,
  listPlatformPermissions,
  listPlatformRoles,
  listPlatformStaff,
  removePlatformStaff,
  resendInvite,
  updatePlatformRole,
  updatePlatformStaff,
} from "@/lib/api";
import {
  adminStaffRolesTabs,
  getAdminStaffStats,
  getPlatformRoleStats,
  platformPermissionCatalog as fallbackPermissionCatalog,
  platformPermissionGroups as fallbackPermissionGroups,
  staffDisplayName,
  type AdminStaffRolesTab,
  type PlatformRoleKind,
  type PlatformRoleRecord,
  type PlatformRoleStatus,
  type PlatformStaffRecord,
  type PlatformStaffStatus,
} from "@/lib/demo-admin-staff-roles";
import { mapPlatformRole, mapPlatformStaff } from "@/lib/staff-roles-map";
import { toast } from "@/lib/toast";

type StaffConfirmAction = "resend" | "suspend" | "activate" | "remove" | null;
type RoleConfirmAction = "activate" | "deactivate" | "delete" | null;

type InviteForm = {
  firstName: string;
  lastName: string;
  email: string;
  roleId: string;
};

type RoleForm = {
  name: string;
  description: string;
  status: PlatformRoleStatus;
  permissionIds: string[];
};

const emptyInviteForm: InviteForm = {
  firstName: "",
  lastName: "",
  email: "",
  roleId: "",
};

const emptyRoleForm: RoleForm = {
  name: "",
  description: "",
  status: "Active",
  permissionIds: [],
};

function StaffStatusPill({ status }: { status: PlatformStaffStatus }) {
  const styles: Record<PlatformStaffStatus, string> = {
    Active: "bg-[#e8f9ea] text-primary",
    Invited: "bg-[#fff4e5] text-warning",
    Suspended: "bg-[#fdecee] text-danger",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function RoleStatusPill({ status }: { status: PlatformRoleStatus }) {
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

function KindPill({ kind }: { kind: PlatformRoleKind }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        kind === "System"
          ? "bg-[#e8eef8] text-navy"
          : "bg-[#eef2ff] text-[#3b5bdb]"
      }`}
    >
      {kind}
    </span>
  );
}

export function AdminStaffRolesPage() {
  const [tab, setTab] = useState<AdminStaffRolesTab>("staff");
  const [staff, setStaff] = useState<PlatformStaffRecord[]>([]);
  const [roles, setRoles] = useState<PlatformRoleRecord[]>([]);
  const [permissionCatalog, setPermissionCatalog] = useState(
    fallbackPermissionCatalog,
  );
  const [permissionGroups, setPermissionGroups] = useState(
    fallbackPermissionGroups,
  );
  const [search, setSearch] = useState("");
  const [staffStatus, setStaffStatus] = useState<PlatformStaffStatus | "all">(
    "all",
  );
  const [staffRoleFilter, setStaffRoleFilter] = useState("all");
  const [roleKind, setRoleKind] = useState<PlatformRoleKind | "all">("all");
  const [roleStatus, setRoleStatus] = useState<PlatformRoleStatus | "all">(
    "all",
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [selectedRoleId, setSelectedRoleId] = useState("");

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteForm, setInviteForm] = useState<InviteForm>(emptyInviteForm);
  const [roleEditorOpen, setRoleEditorOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<PlatformRoleRecord | null>(
    null,
  );
  const [roleForm, setRoleForm] = useState<RoleForm>(emptyRoleForm);
  const [changeRoleTarget, setChangeRoleTarget] =
    useState<PlatformStaffRecord | null>(null);
  const [changeRoleId, setChangeRoleId] = useState("");

  const [staffConfirmAction, setStaffConfirmAction] =
    useState<StaffConfirmAction>(null);
  const [staffConfirmTarget, setStaffConfirmTarget] =
    useState<PlatformStaffRecord | null>(null);
  const [roleConfirmAction, setRoleConfirmAction] =
    useState<RoleConfirmAction>(null);
  const [roleConfirmTarget, setRoleConfirmTarget] =
    useState<PlatformRoleRecord | null>(null);

  async function refresh() {
    const [staffRes, rolesRes] = await Promise.all([
      listPlatformStaff(),
      listPlatformRoles(),
    ]);
    const nextRoles = rolesRes.items.map(mapPlatformRole);
    const nextStaff = staffRes.items.map(mapPlatformStaff);
    setRoles(nextRoles);
    setStaff(nextStaff);
    setSelectedRoleId((current) =>
      nextRoles.some((role) => role.id === current)
        ? current
        : (nextRoles[0]?.id ?? ""),
    );
  }

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const catalog = await listPlatformPermissions().catch(() => null);
        if (!cancelled && catalog) {
          setPermissionGroups(
            catalog.groups as typeof fallbackPermissionGroups,
          );
          setPermissionCatalog(catalog.items as typeof fallbackPermissionCatalog);
        }
        await refresh();
      } catch (error) {
        if (!cancelled) {
          toast.error(
            "Unable to load staff & roles",
            error instanceof Error ? error.message : "Please try again.",
          );
        }
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const staffStats = useMemo(() => getAdminStaffStats(staff), [staff]);
  const roleStats = useMemo(() => getPlatformRoleStats(roles), [roles]);

  const activeRoles = useMemo(
    () => roles.filter((role) => role.status === "Active"),
    [roles],
  );

  const selectedRole = useMemo(
    () => roles.find((role) => role.id === selectedRoleId) ?? null,
    [roles, selectedRoleId],
  );

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staff.filter((item) => {
      if (staffStatus !== "all" && item.status !== staffStatus) return false;
      if (staffRoleFilter !== "all" && item.roleId !== staffRoleFilter) {
        return false;
      }
      if (!q) return true;
      const name = staffDisplayName(item).toLowerCase();
      return (
        name.includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.roleName.toLowerCase().includes(q)
      );
    });
  }, [staff, search, staffStatus, staffRoleFilter]);

  const filteredRoles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return roles.filter((role) => {
      if (roleKind !== "all" && role.kind !== roleKind) return false;
      if (roleStatus !== "all" && role.status !== roleStatus) return false;
      if (!q) return true;
      return (
        role.name.toLowerCase().includes(q) ||
        role.description.toLowerCase().includes(q)
      );
    });
  }, [roles, search, roleKind, roleStatus]);

  const filtered = tab === "staff" ? filteredStaff : filteredRoles;
  const hasActiveFilters =
    Boolean(search.trim()) ||
    (tab === "staff" &&
      (staffStatus !== "all" || staffRoleFilter !== "all")) ||
    (tab === "roles" && (roleKind !== "all" || roleStatus !== "all"));

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [search, tab, staffStatus, staffRoleFilter, roleKind, roleStatus, pageSize]);

  function clearFilters() {
    setSearch("");
    setStaffStatus("all");
    setStaffRoleFilter("all");
    setRoleKind("all");
    setRoleStatus("all");
    setPage(1);
  }

  function openInvite() {
    setInviteForm({
      ...emptyInviteForm,
      roleId: activeRoles[0]?.id ?? "",
    });
    setInviteOpen(true);
  }

  function submitInvite(event: FormEvent) {
    event.preventDefault();
    if (
      !inviteForm.firstName.trim() ||
      !inviteForm.lastName.trim() ||
      !inviteForm.email.trim() ||
      !inviteForm.roleId
    ) {
      toast.error("Missing details", "Name, email, and role are required.");
      return;
    }

    const role = roles.find((item) => item.id === inviteForm.roleId);
    const roleCode = role?.code;
    if (!role || !roleCode) {
      toast.error("Invalid role", "Select an active platform role.");
      return;
    }

    void (async () => {
      try {
        await createInvite({
          email: inviteForm.email.trim().toLowerCase(),
          role: roleCode,
          firstName: inviteForm.firstName.trim(),
          lastName: inviteForm.lastName.trim(),
        });
        toast.success("Invite sent", inviteForm.email.trim().toLowerCase());
        setInviteOpen(false);
        setInviteForm(emptyInviteForm);
        await refresh();
      } catch (error) {
        toast.error(
          "Invite failed",
          error instanceof Error ? error.message : "Please try again.",
        );
      }
    })();
  }

  function openCreateRole() {
    setEditingRole(null);
    setRoleForm(emptyRoleForm);
    setRoleEditorOpen(true);
  }

  function openEditRole(role: PlatformRoleRecord) {
    if (role.kind === "System") {
      toast.error(
        "System role locked",
        "System roles keep fixed permissions. Adjust membership instead.",
      );
      return;
    }
    setEditingRole(role);
    setRoleForm({
      name: role.name,
      description: role.description,
      status: role.status,
      permissionIds: [...role.permissionIds],
    });
    setRoleEditorOpen(true);
  }

  function togglePermission(permissionId: string) {
    setRoleForm((prev) => ({
      ...prev,
      permissionIds: prev.permissionIds.includes(permissionId)
        ? prev.permissionIds.filter((id) => id !== permissionId)
        : [...prev.permissionIds, permissionId],
    }));
  }

  function saveRole(event: FormEvent) {
    event.preventDefault();
    if (!roleForm.name.trim()) {
      toast.error("Missing details", "Role name is required.");
      return;
    }
    if (roleForm.permissionIds.length === 0) {
      toast.error("Permissions required", "Select at least one permission.");
      return;
    }

    void (async () => {
      try {
        if (editingRole) {
          await updatePlatformRole(editingRole.id, {
            name: roleForm.name.trim(),
            description: roleForm.description.trim(),
            status: roleForm.status === "Active" ? "active" : "inactive",
            permissionCodes: roleForm.permissionIds,
          });
          toast.success("Role updated", roleForm.name.trim());
        } else {
          const created = await createPlatformRole({
            name: roleForm.name.trim(),
            description: roleForm.description.trim() || "Custom platform role",
            status: roleForm.status === "Active" ? "active" : "inactive",
            permissionCodes: roleForm.permissionIds,
          });
          setSelectedRoleId(created.id);
          toast.success("Role created", created.name);
        }
        setRoleEditorOpen(false);
        setEditingRole(null);
        setRoleForm(emptyRoleForm);
        await refresh();
      } catch (error) {
        toast.error(
          "Unable to save role",
          error instanceof Error ? error.message : "Please try again.",
        );
      }
    })();
  }

  function applyStaffConfirm() {
    if (!staffConfirmAction || !staffConfirmTarget) return;
    const target = staffConfirmTarget;
    const action = staffConfirmAction;
    setStaffConfirmAction(null);
    setStaffConfirmTarget(null);

    void (async () => {
      try {
        if (action === "resend") {
          if (!target.pendingInviteId) {
            toast.error("No pending invite", "This person has already accepted.");
            return;
          }
          await resendInvite(target.pendingInviteId);
          toast.success("Invite resent", target.email);
        } else if (action === "suspend") {
          await updatePlatformStaff(target.id, { status: "disabled" });
          toast.success("Staff suspended", staffDisplayName(target));
        } else if (action === "activate") {
          await updatePlatformStaff(target.id, { status: "active" });
          toast.success("Staff activated", staffDisplayName(target));
        } else {
          await removePlatformStaff(target.id);
          toast.success("Staff removed", staffDisplayName(target));
        }
        await refresh();
      } catch (error) {
        toast.error(
          "Unable to update staff",
          error instanceof Error ? error.message : "Please try again.",
        );
      }
    })();
  }

  function applyRoleConfirm() {
    if (!roleConfirmAction || !roleConfirmTarget) return;
    const target = roleConfirmTarget;
    const action = roleConfirmAction;
    setRoleConfirmAction(null);
    setRoleConfirmTarget(null);

    void (async () => {
      try {
        if (action === "delete") {
          await deletePlatformRole(target.id);
          toast.success("Role deleted", target.name);
        } else if (action === "deactivate") {
          await updatePlatformRole(target.id, { status: "inactive" });
          toast.success("Role deactivated", target.name);
        } else {
          await updatePlatformRole(target.id, { status: "active" });
          toast.success("Role activated", target.name);
        }
        await refresh();
      } catch (error) {
        toast.error(
          "Unable to update role",
          error instanceof Error ? error.message : "Please try again.",
        );
      }
    })();
  }

  function applyChangeRole() {
    if (!changeRoleTarget || !changeRoleId) return;
    const role = roles.find((item) => item.id === changeRoleId);
    const roleCode = role?.code;
    if (!role || !roleCode) return;
    const target = changeRoleTarget;
    setChangeRoleTarget(null);
    setChangeRoleId("");

    void (async () => {
      try {
        await updatePlatformStaff(target.id, { roleCode });
        toast.success(
          "Role updated",
          `${staffDisplayName(target)} → ${role.name}`,
        );
        await refresh();
      } catch (error) {
        toast.error(
          "Unable to change role",
          error instanceof Error ? error.message : "Please try again.",
        );
      }
    })();
  }

  return (
    <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-3xl">
          <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
            Admin Staff & Roles
          </h1>
          <p className="mt-1.5 text-sm text-muted sm:text-base">
            Invite platform operators and control what each admin role can
            access across Workvale.
          </p>
        </div>
        <button
          type="button"
          onClick={tab === "staff" ? openInvite : openCreateRole}
          className="shrink-0 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          {tab === "staff" ? "+ Invite staff" : "+ Create role"}
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tab === "staff" ? (
          <>
            <StatCard
              label="Total staff"
              value={staffStats.total}
              hint="Platform admin accounts"
            />
            <StatCard
              label="Active"
              value={staffStats.active}
              hint="Can sign in today"
              hintTone="success"
            />
            <StatCard
              label="Invited"
              value={staffStats.invited}
              hint="Pending acceptance"
              hintTone="info"
            />
            <StatCard
              label="Suspended"
              value={staffStats.suspended}
              hint="Access currently blocked"
            />
          </>
        ) : (
          <>
            <StatCard
              label="Total roles"
              value={roleStats.total}
              hint="System and custom roles"
            />
            <StatCard
              label="System"
              value={roleStats.system}
              hint="Seeded platform defaults"
            />
            <StatCard
              label="Custom"
              value={roleStats.custom}
              hint="Created by Super Admins"
              hintTone="info"
            />
            <StatCard
              label="Active roles"
              value={roleStats.active}
              hint="Assignable to staff"
              hintTone="success"
            />
          </>
        )}
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <div className="flex flex-col gap-4 border-b border-border px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-semibold text-navy">
              Access directory
            </h2>
            <p className="mt-1 text-sm text-muted">
              Switch between staff invitations and role permission sets.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {adminStaffRolesTabs.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`rounded-full px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition ${
                  tab === item.id
                    ? "bg-navy text-white"
                    : "bg-surface text-muted hover:text-navy"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4 border-b border-border px-5 py-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
            <label className="relative min-w-0 flex-1">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={
                  tab === "staff"
                    ? "Search by name, email or role..."
                    : "Search by role name or description..."
                }
                className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
              />
            </label>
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

          {tab === "staff" ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:max-w-xl">
              <CustomSelect
                label="Status"
                value={staffStatus}
                onChange={(value) =>
                  setStaffStatus(value as PlatformStaffStatus | "all")
                }
                options={[
                  { value: "all", label: "All statuses" },
                  { value: "Active", label: "Active" },
                  { value: "Invited", label: "Invited" },
                  { value: "Suspended", label: "Suspended" },
                ]}
              />
              <CustomSelect
                label="Role"
                value={staffRoleFilter}
                onChange={setStaffRoleFilter}
                options={[
                  { value: "all", label: "All roles" },
                  ...roles.map((role) => ({
                    value: role.id,
                    label: role.name,
                  })),
                ]}
              />
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:max-w-xl">
              <CustomSelect
                label="Kind"
                value={roleKind}
                onChange={(value) =>
                  setRoleKind(value as PlatformRoleKind | "all")
                }
                options={[
                  { value: "all", label: "All kinds" },
                  { value: "System", label: "System" },
                  { value: "Custom", label: "Custom" },
                ]}
              />
              <CustomSelect
                label="Status"
                value={roleStatus}
                onChange={(value) =>
                  setRoleStatus(value as PlatformRoleStatus | "all")
                }
                options={[
                  { value: "all", label: "All statuses" },
                  { value: "Active", label: "Active" },
                  { value: "Inactive", label: "Inactive" },
                ]}
              />
            </div>
          )}
        </div>

        {tab === "staff" ? (
          <>
            {paged.length === 0 ? (
              <div className="px-6 py-16 text-center text-sm text-muted">
                No staff match these filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-left text-sm">
                  <thead className="border-b border-border bg-surface/70 text-xs tracking-wide text-muted uppercase">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Staff</th>
                      <th className="px-5 py-3 font-semibold">Role</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 font-semibold">Invited</th>
                      <th className="px-5 py-3 font-semibold">Last active</th>
                      <th className="px-5 py-3 font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(paged as PlatformStaffRecord[]).map((item) => (
                      <tr
                        key={item.id}
                        className="border-b border-border last:border-b-0"
                      >
                        <td className="px-5 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            <span
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
                              style={{ backgroundColor: item.accent }}
                            >
                              {item.initials}
                            </span>
                            <div>
                              <p className="font-semibold text-navy">
                                {staffDisplayName(item)}
                              </p>
                              <p className="text-xs text-muted">{item.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap text-muted">
                          {item.roleName}
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <StaffStatusPill status={item.status} />
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap text-muted">
                          {item.invitedAt}
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap text-muted">
                          {item.lastActive}
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <RowActionsMenu
                            aria-label={`Actions for ${staffDisplayName(item)}`}
                            items={[
                              {
                                label: "Change role",
                                onClick: () => {
                                  setChangeRoleTarget(item);
                                  setChangeRoleId(item.roleId);
                                },
                              },
                              ...(item.status === "Invited"
                                ? [
                                    {
                                      label: "Resend invite",
                                      onClick: () => {
                                        setStaffConfirmTarget(item);
                                        setStaffConfirmAction("resend");
                                      },
                                    },
                                  ]
                                : []),
                              ...(item.status === "Active"
                                ? [
                                    {
                                      label: "Suspend",
                                      onClick: () => {
                                        setStaffConfirmTarget(item);
                                        setStaffConfirmAction("suspend");
                                      },
                                      tone: "warning" as const,
                                      separatorBefore: true,
                                    },
                                  ]
                                : []),
                              ...(item.status === "Suspended"
                                ? [
                                    {
                                      label: "Activate",
                                      onClick: () => {
                                        setStaffConfirmTarget(item);
                                        setStaffConfirmAction("activate");
                                      },
                                    },
                                  ]
                                : []),
                              {
                                label: "Remove",
                                onClick: () => {
                                  setStaffConfirmTarget(item);
                                  setStaffConfirmAction("remove");
                                },
                                tone: "danger" as const,
                                separatorBefore: true,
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
          </>
        ) : (
          <div className="grid gap-0 xl:grid-cols-[1.15fr_0.85fr]">
            <div className="min-w-0 border-b border-border xl:border-r xl:border-b-0">
              {paged.length === 0 ? (
                <div className="px-6 py-16 text-center text-sm text-muted">
                  No roles match these filters.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-left text-sm">
                    <thead className="border-b border-border bg-surface/70 text-xs tracking-wide text-muted uppercase">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Role</th>
                        <th className="px-5 py-3 font-semibold">Kind</th>
                        <th className="px-5 py-3 font-semibold">Status</th>
                        <th className="px-5 py-3 font-semibold">Members</th>
                        <th className="px-5 py-3 font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(paged as PlatformRoleRecord[]).map((role) => (
                        <tr
                          key={role.id}
                          className={`border-b border-border last:border-b-0 ${
                            selectedRoleId === role.id ? "bg-surface/50" : ""
                          }`}
                        >
                          <td className="px-5 py-4">
                            <button
                              type="button"
                              onClick={() => setSelectedRoleId(role.id)}
                              className="text-left"
                            >
                              <p className="font-semibold text-navy hover:text-primary">
                                {role.name}
                              </p>
                              <p className="mt-1 max-w-xs text-xs text-muted line-clamp-2">
                                {role.description}
                              </p>
                            </button>
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap">
                            <KindPill kind={role.kind} />
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap">
                            <RoleStatusPill status={role.status} />
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap text-muted">
                            {role.memberCount}
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap">
                            <RowActionsMenu
                              aria-label={`Actions for ${role.name}`}
                              items={[
                                {
                                  label: "View permissions",
                                  onClick: () => setSelectedRoleId(role.id),
                                },
                                ...(role.kind === "Custom"
                                  ? [
                                      {
                                        label: "Edit role",
                                        onClick: () => openEditRole(role),
                                      },
                                    ]
                                  : []),
                                ...(role.status === "Active"
                                  ? [
                                      {
                                        label: "Deactivate",
                                        onClick: () => {
                                          setRoleConfirmTarget(role);
                                          setRoleConfirmAction("deactivate");
                                        },
                                        tone: "warning" as const,
                                        separatorBefore: true,
                                      },
                                    ]
                                  : [
                                      {
                                        label: "Activate",
                                        onClick: () => {
                                          setRoleConfirmTarget(role);
                                          setRoleConfirmAction("activate");
                                        },
                                      },
                                    ]),
                                ...(role.kind === "Custom"
                                  ? [
                                      {
                                        label: "Delete",
                                        onClick: () => {
                                          setRoleConfirmTarget(role);
                                          setRoleConfirmAction("delete");
                                        },
                                        tone: "danger" as const,
                                        separatorBefore: true,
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
            </div>

            <aside className="px-5 py-5">
              {selectedRole ? (
                <div className="space-y-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-navy">
                        {selectedRole.name}
                      </h3>
                      <KindPill kind={selectedRole.kind} />
                      <RoleStatusPill status={selectedRole.status} />
                    </div>
                    <p className="mt-2 text-sm text-muted">
                      {selectedRole.description}
                    </p>
                    <p className="mt-2 text-xs text-muted">
                      {selectedRole.memberCount} member
                      {selectedRole.memberCount === 1 ? "" : "s"} · Updated{" "}
                      {selectedRole.updatedAt}
                    </p>
                  </div>

                  <div className="space-y-4">
                    {permissionGroups.map((group) => {
                      const permissions = permissionCatalog.filter(
                        (item) => item.group === group.id,
                      );
                      const enabled = permissions.filter((item) =>
                        selectedRole.permissionIds.includes(item.id),
                      );
                      if (enabled.length === 0) return null;
                      return (
                        <div key={group.id}>
                          <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                            {group.label}
                          </p>
                          <ul className="mt-2 space-y-2">
                            {enabled.map((permission) => (
                              <li
                                key={permission.id}
                                className="rounded-xl bg-surface px-3 py-2"
                              >
                                <p className="text-sm font-semibold text-navy">
                                  {permission.label}
                                </p>
                                <p className="text-xs text-muted">
                                  {permission.description}
                                </p>
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                  </div>

                  {selectedRole.kind === "Custom" ? (
                    <button
                      type="button"
                      onClick={() => openEditRole(selectedRole)}
                      className="rounded-xl border border-border px-4 py-2 text-sm font-semibold text-navy hover:bg-surface"
                    >
                      Edit permissions
                    </button>
                  ) : (
                    <p className="text-xs text-muted">
                      System roles stay available. Adjust membership from the
                      staff tab instead.
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted">Select a role to inspect permissions.</p>
              )}
            </aside>
          </div>
        )}

        <TablePagination
          page={currentPage}
          pageSize={pageSize}
          totalItems={filtered.length}
          itemLabel={tab === "staff" ? "staff" : "roles"}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </section>

      {inviteOpen ? (
        <Modal title="Invite admin staff" onClose={() => setInviteOpen(false)}>
          <form onSubmit={submitInvite} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <FieldInput
                id="inviteFirstName"
                label="First name"
                required
                value={inviteForm.firstName}
                onChange={(value) =>
                  setInviteForm((prev) => ({ ...prev, firstName: value }))
                }
                placeholder="Ada"
              />
              <FieldInput
                id="inviteLastName"
                label="Last name"
                required
                value={inviteForm.lastName}
                onChange={(value) =>
                  setInviteForm((prev) => ({ ...prev, lastName: value }))
                }
                placeholder="Okoro"
              />
            </div>
            <FieldInput
              id="inviteEmail"
              label="Work email"
              required
              type="email"
              value={inviteForm.email}
              onChange={(value) =>
                setInviteForm((prev) => ({ ...prev, email: value }))
              }
              placeholder="name@workvale.com"
            />
            <CustomSelect
              label="Role"
              value={inviteForm.roleId}
              onChange={(value) =>
                setInviteForm((prev) => ({ ...prev, roleId: value }))
              }
              options={activeRoles.map((role) => ({
                value: role.id,
                label: role.name,
              }))}
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="rounded-xl border border-border px-4 py-2 text-sm font-semibold text-navy hover:bg-surface"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover"
              >
                Send invite
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {roleEditorOpen ? (
        <Modal
          title={editingRole ? "Edit role" : "Create role"}
          onClose={() => {
            setRoleEditorOpen(false);
            setEditingRole(null);
            setRoleForm(emptyRoleForm);
          }}
        >
          <form onSubmit={saveRole} className="space-y-4">
            <FieldInput
              id="roleName"
              label="Role name"
              required
              value={roleForm.name}
              onChange={(value) =>
                setRoleForm((prev) => ({ ...prev, name: value }))
              }
              placeholder="e.g. Compliance Reviewer"
            />
            <FieldTextarea
              id="roleDescription"
              label="Description"
              value={roleForm.description}
              onChange={(value) =>
                setRoleForm((prev) => ({ ...prev, description: value }))
              }
              placeholder="What this role is responsible for"
            />
            <CustomSelect
              label="Status"
              value={roleForm.status}
              onChange={(value) =>
                setRoleForm((prev) => ({
                  ...prev,
                  status: value as PlatformRoleStatus,
                }))
              }
              options={[
                { value: "Active", label: "Active" },
                { value: "Inactive", label: "Inactive" },
              ]}
            />

            <div className="space-y-4">
              <p className="text-sm font-semibold text-navy">Permissions</p>
              {permissionGroups.map((group) => {
                const permissions = permissionCatalog.filter(
                  (item) => item.group === group.id,
                );
                return (
                  <div key={group.id}>
                    <p className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">
                      {group.label}
                    </p>
                    <div className="space-y-2">
                      {permissions.map((permission) => {
                        const checked = roleForm.permissionIds.includes(
                          permission.id,
                        );
                        return (
                          <label
                            key={permission.id}
                            className="flex cursor-pointer items-start gap-3 rounded-xl border border-border px-3 py-2.5 hover:bg-surface/60"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => togglePermission(permission.id)}
                              className="mt-1 h-4 w-4 rounded border-border text-primary focus:ring-primary/30"
                            />
                            <span>
                              <span className="block text-sm font-semibold text-navy">
                                {permission.label}
                              </span>
                              <span className="block text-xs text-muted">
                                {permission.description}
                              </span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setRoleEditorOpen(false);
                  setEditingRole(null);
                  setRoleForm(emptyRoleForm);
                }}
                className="rounded-xl border border-border px-4 py-2 text-sm font-semibold text-navy hover:bg-surface"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover"
              >
                {editingRole ? "Save changes" : "Create role"}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {changeRoleTarget ? (
        <Modal
          title="Change staff role"
          onClose={() => {
            setChangeRoleTarget(null);
            setChangeRoleId("");
          }}
        >
          <div className="space-y-4">
            <p className="text-sm text-muted">
              Update the platform role for{" "}
              <span className="font-semibold text-navy">
                {staffDisplayName(changeRoleTarget)}
              </span>
              .
            </p>
            <CustomSelect
              label="Role"
              value={changeRoleId}
              onChange={setChangeRoleId}
              options={activeRoles.map((role) => ({
                value: role.id,
                label: role.name,
              }))}
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setChangeRoleTarget(null);
                  setChangeRoleId("");
                }}
                className="rounded-xl border border-border px-4 py-2 text-sm font-semibold text-navy hover:bg-surface"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={applyChangeRole}
                className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover"
              >
                Save role
              </button>
            </div>
          </div>
        </Modal>
      ) : null}

      {staffConfirmAction && staffConfirmTarget ? (
        <ConfirmModal
          heading={
            staffConfirmAction === "resend"
              ? "Resend invite?"
              : staffConfirmAction === "suspend"
                ? "Suspend staff?"
                : staffConfirmAction === "activate"
                  ? "Activate staff?"
                  : "Remove staff?"
          }
          body={
            staffConfirmAction === "resend"
              ? `Send another invite email to ${staffConfirmTarget.email}.`
              : staffConfirmAction === "suspend"
                ? `${staffDisplayName(staffConfirmTarget)} will lose platform access until reactivated.`
                : staffConfirmAction === "activate"
                  ? `${staffDisplayName(staffConfirmTarget)} will regain platform access.`
                  : `${staffDisplayName(staffConfirmTarget)} will be removed from the admin staff list.`
          }
          confirmLabel={
            staffConfirmAction === "resend"
              ? "Resend"
              : staffConfirmAction === "suspend"
                ? "Suspend"
                : staffConfirmAction === "activate"
                  ? "Activate"
                  : "Remove"
          }
          danger={staffConfirmAction === "remove" || staffConfirmAction === "suspend"}
          onCancel={() => {
            setStaffConfirmAction(null);
            setStaffConfirmTarget(null);
          }}
          onConfirm={applyStaffConfirm}
        />
      ) : null}

      {roleConfirmAction && roleConfirmTarget ? (
        <ConfirmModal
          heading={
            roleConfirmAction === "delete"
              ? "Delete role?"
              : roleConfirmAction === "deactivate"
                ? "Deactivate role?"
                : "Activate role?"
          }
          body={
            roleConfirmAction === "delete"
              ? `“${roleConfirmTarget.name}” will be removed if no staff are assigned.`
              : roleConfirmAction === "deactivate"
                ? `“${roleConfirmTarget.name}” will no longer be assignable to new staff.`
                : `“${roleConfirmTarget.name}” will become assignable again.`
          }
          confirmLabel={
            roleConfirmAction === "delete"
              ? "Delete"
              : roleConfirmAction === "deactivate"
                ? "Deactivate"
                : "Activate"
          }
          danger={roleConfirmAction === "delete"}
          onCancel={() => {
            setRoleConfirmAction(null);
            setRoleConfirmTarget(null);
          }}
          onConfirm={applyRoleConfirm}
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
  heading,
  body,
  confirmLabel,
  danger,
  onCancel,
  onConfirm,
}: {
  heading: string;
  body: string;
  confirmLabel: string;
  danger?: boolean;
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
            onClick={onCancel}
            className="rounded-xl border border-border px-4 py-2 text-sm font-semibold text-navy hover:bg-surface"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-xl px-4 py-2 text-sm font-semibold text-white ${
              danger
                ? "bg-danger hover:bg-[#e0352b]"
                : "bg-primary hover:bg-primary-hover"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
