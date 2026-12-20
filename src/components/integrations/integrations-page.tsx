"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { CustomSelect } from "@/components/ui/custom-select";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Pill, type PillTone } from "@/components/ui/pill";
import { StatCard } from "@/components/ui/stat-card";
import {
  listPlatformProviderStatuses,
  type ApiPlatformProviderStatus,
} from "@/lib/api";
import { useQueryErrorToast } from "@/lib/use-query-error-toast";

const statusTone: Record<ApiPlatformProviderStatus["status"], PillTone> = {
  Connected: "success",
  Disconnected: "muted",
  Error: "danger",
  "Coming soon": "accent",
};

const EMPTY_ITEMS: ApiPlatformProviderStatus[] = [];

export function IntegrationsPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [detailTarget, setDetailTarget] =
    useState<ApiPlatformProviderStatus | null>(null);

  const providersQuery = useQuery({
    queryKey: ["integrations", "providers"] as const,
    queryFn: () => listPlatformProviderStatuses(),
  });
  useQueryErrorToast(
    providersQuery.error,
    "Could not load platform provider status",
  );

  const items = providersQuery.data?.items ?? EMPTY_ITEMS;

  const categories = useMemo(() => {
    const unique = Array.from(new Set(items.map((item) => item.category)));
    return [
      { value: "all", label: "All categories" },
      ...unique.map((value) => ({ value, label: value })),
    ];
  }, [items]);

  const stats = useMemo(() => {
    const connected = items.filter((i) => i.status === "Connected").length;
    const attention = items.filter(
      (i) => i.status === "Disconnected" || i.status === "Error",
    ).length;
    const comingSoon = items.filter((i) => i.status === "Coming soon").length;
    return { total: items.length, connected, attention, comingSoon };
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (status !== "all" && item.status !== status) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.provider.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [items, search, category, status]);

  const hasActiveFilters =
    Boolean(search.trim()) || category !== "all" || status !== "all";

  return (
    <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl">
          <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
            Integrations
          </h1>
          <p className="mt-1.5 text-sm text-muted sm:text-base">
            Live status of payment, storage, email, and queue providers
            configured on the WorkVale backend.
          </p>
        </div>
        <button
          type="button"
          onClick={() => providersQuery.refetch()}
          disabled={providersQuery.isFetching}
          className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy transition hover:bg-surface disabled:opacity-50"
        >
          {providersQuery.isFetching ? "Checking…" : "Refresh status"}
        </button>
      </div>

      <div
        role="status"
        className="rounded-2xl border border-border bg-surface px-4 py-3 text-sm text-navy"
      >
        <p className="font-semibold">Managed via backend environment</p>
        <p className="mt-0.5 text-muted">
          Status below is live from <code className="font-mono text-xs">/platform/integrations/providers</code>.
          Secrets are never returned to the browser; rotate keys in the backend
          environment and restart the API.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Providers"
          value={providersQuery.isPending ? "—" : stats.total}
          hint="Platform services"
        />
        <StatCard
          label="Connected"
          value={providersQuery.isPending ? "—" : stats.connected}
          hint="Configured in backend env"
          tone="success"
        />
        <StatCard
          label="Not configured"
          value={providersQuery.isPending ? "—" : stats.attention}
          hint="Disconnected or fallback mode"
          tone={stats.attention > 0 ? "warning" : undefined}
        />
        <StatCard
          label="Coming soon"
          value={providersQuery.isPending ? "—" : stats.comingSoon}
          hint="Planned integrations"
        />
      </div>

      <div className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_200px_200px]">
          <label className="relative block">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search providers…"
              className="h-10 w-full rounded-xl border border-border bg-surface pr-3 pl-9 text-sm text-navy outline-none focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
            />
          </label>
          <CustomSelect
            value={category}
            onChange={setCategory}
            options={categories}
          />
          <CustomSelect
            value={status}
            onChange={setStatus}
            options={[
              { value: "all", label: "All statuses" },
              { value: "Connected", label: "Connected" },
              { value: "Disconnected", label: "Disconnected" },
              { value: "Coming soon", label: "Coming soon" },
            ]}
          />
        </div>

        {providersQuery.isPending ? (
          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-48 animate-pulse rounded-2xl border border-border bg-surface"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              title="No matching providers"
              description="Try clearing your search or filters."
              actionLabel={hasActiveFilters ? "Clear filters" : undefined}
              onAction={
                hasActiveFilters
                  ? () => {
                      setSearch("");
                      setCategory("all");
                      setStatus("all");
                    }
                  : undefined
              }
            />
          </div>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="flex flex-col rounded-2xl border border-border bg-white p-5 transition hover:border-primary/30"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-navy">
                      {item.name}
                    </h2>
                    <p className="text-xs text-muted">{item.provider}</p>
                  </div>
                  <Pill tone={statusTone[item.status]}>{item.status}</Pill>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <Pill>{item.category}</Pill>
                  {item.environment !== "N/A" ? (
                    <Pill tone="info">{item.environment}</Pill>
                  ) : null}
                </div>

                <p className="mt-3 flex-1 text-sm text-muted">
                  {item.description}
                </p>

                <p className="mt-4 border-t border-border pt-3 text-xs text-navy">
                  {item.detail}
                </p>

                <div className="mt-4">
                  <button
                    type="button"
                    onClick={() => setDetailTarget(item)}
                    className="rounded-xl border border-border px-3 py-2 text-sm font-semibold text-navy transition hover:bg-surface"
                  >
                    Details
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
          size="md"
        >
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-2">
              <Pill tone={statusTone[detailTarget.status]}>
                {detailTarget.status}
              </Pill>
              <Pill>{detailTarget.category}</Pill>
              {detailTarget.environment !== "N/A" ? (
                <Pill tone="info">{detailTarget.environment}</Pill>
              ) : null}
            </div>
            <p className="text-muted">{detailTarget.description}</p>
            <div className="rounded-xl border border-border bg-surface p-3 text-xs text-navy">
              {detailTarget.detail}
            </div>
            <p className="text-xs text-muted">
              Checked at {new Date(detailTarget.updatedAt).toLocaleString()}
            </p>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
