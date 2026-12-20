"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { useAdminSession } from "@/components/dashboard/admin-session-provider";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { visibleAdminNavSections } from "@/lib/admin-nav";
import {
  platformSearch,
  type PlatformSearchHit,
  type PlatformSearchResponse,
} from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";

type PageHit = {
  id: string;
  type: "page";
  title: string;
  subtitle: string;
  href: string;
};

type SearchRow = PlatformSearchHit | PageHit;

const EMPTY_RESULTS: Omit<PlatformSearchResponse, "q"> = {
  companies: [],
  employees: [],
  tickets: [],
  invoices: [],
  staff: [],
};

const TYPE_LABELS: Record<SearchRow["type"], string> = {
  company: "Company",
  employee: "Employee",
  ticket: "Ticket",
  invoice: "Invoice",
  staff: "Staff",
  page: "Page",
};

function matchPages(q: string, pages: PageHit[]): PageHit[] {
  const needle = q.trim().toLowerCase();
  if (!needle) return [];
  return pages
    .filter(
      (page) =>
        page.title.toLowerCase().includes(needle) ||
        page.subtitle.toLowerCase().includes(needle),
    )
    .slice(0, 6);
}

export function GlobalSearch() {
  const router = useRouter();
  const { can } = useAdminSession();
  const listId = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const trimmed = query.trim();

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(trimmed), 250);
    return () => window.clearTimeout(timer);
  }, [trimmed]);

  const searchQuery = useQuery({
    queryKey: queryKeys.search.platform(debounced),
    queryFn: () => platformSearch(debounced),
    enabled: debounced.length >= 2,
    staleTime: 30_000,
  });
  const searching = trimmed.length >= 2;
  const results =
    searching && searchQuery.data ? searchQuery.data : EMPTY_RESULTS;
  const loading =
    searching && (debounced !== trimmed || searchQuery.isFetching);
  const error =
    searching && searchQuery.error
      ? searchQuery.error instanceof Error
        ? searchQuery.error.message
        : "Unable to search right now."
      : null;

  const pageShortcuts = useMemo<PageHit[]>(
    () =>
      visibleAdminNavSections(can).flatMap((section) =>
        section.items.length === 0 && section.href
          ? [
              {
                id: `page-${section.id}`,
                type: "page" as const,
                title: section.label,
                subtitle: "Go to page",
                href: section.href,
              },
            ]
          : section.items.map((item) => ({
              id: `page-${item.href}`,
              type: "page" as const,
              title: item.label,
              subtitle: section.label,
              href: item.href,
            })),
      ),
    [can],
  );
  const pages = useMemo(
    () => matchPages(query, pageShortcuts),
    [query, pageShortcuts],
  );

  const grouped = useMemo(
    () =>
      [
        { key: "companies", label: "Companies", items: results.companies },
        { key: "employees", label: "Employees", items: results.employees },
        { key: "tickets", label: "Support tickets", items: results.tickets },
        { key: "invoices", label: "Platform invoices", items: results.invoices },
        { key: "staff", label: "Platform staff", items: results.staff },
        { key: "pages", label: "Pages", items: pages },
      ].filter((group) => group.items.length > 0),
    [results, pages],
  );

  const rows = useMemo<SearchRow[]>(
    () => grouped.flatMap((group) => group.items as SearchRow[]),
    [grouped],
  );

  const close = useCallback(() => {
    setOpen(false);
    setActiveIndex(0);
  }, []);

  const goTo = useCallback(
    (href: string) => {
      close();
      setQuery("");
      router.push(href);
    },
    [close, router],
  );

  useEffect(() => {
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) close();
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [close]);

  function onInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      inputRef.current?.blur();
      return;
    }
    if (!open || rows.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((current) => (current + 1) % rows.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) => (current - 1 + rows.length) % rows.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      const hit = rows[Math.min(activeIndex, rows.length - 1)];
      if (hit) goTo(hit.href);
    }
  }

  const showPanel = open && trimmed.length >= 1;
  const showEmpty = searching && !loading && !error && rows.length === 0;

  let flatIndex = -1;

  return (
    <div
      ref={rootRef}
      className="relative hidden min-w-[220px] max-w-md flex-1 md:block lg:max-w-sm"
    >
      <label className="relative block">
        <span className="sr-only">Search the platform</span>
        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onInputKeyDown}
          placeholder="Search companies, employees, tickets…"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-autocomplete="list"
          className="h-10 w-full rounded-xl border border-border bg-surface pr-14 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
        />
        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 rounded-md bg-white px-1.5 py-0.5 text-[11px] font-medium text-muted">
          ⌘ K
        </span>
      </label>

      {showPanel ? (
        <div
          id={listId}
          role="listbox"
          className="absolute top-[calc(100%+8px)] right-0 left-0 z-50 overflow-hidden rounded-2xl border border-border bg-white shadow-[0_16px_40px_rgba(5,28,61,0.14)]"
        >
          {trimmed.length < 2 ? (
            <p className="px-4 py-3 text-sm text-muted">
              Type at least 2 characters to search companies, employees,
              tickets, invoices and staff.
            </p>
          ) : null}
          {loading ? (
            <p className="px-4 py-3 text-sm text-muted">Searching…</p>
          ) : null}
          {error ? (
            <p className="px-4 py-3 text-sm text-danger">{error}</p>
          ) : null}
          {showEmpty ? (
            <p className="px-4 py-3 text-sm text-muted">
              No matches for “{trimmed}”.
            </p>
          ) : null}

          <div className="max-h-96 overflow-y-auto py-1">
            {grouped.map((group) => (
              <div key={group.key} className="py-1">
                <p className="px-4 py-1.5 text-[11px] font-semibold tracking-wide text-muted uppercase">
                  {group.label}
                </p>
                <ul>
                  {group.items.map((item) => {
                    flatIndex += 1;
                    const index = flatIndex;
                    const active = index === activeIndex;
                    return (
                      <li
                        key={`${item.type}-${item.id}`}
                        role="option"
                        aria-selected={active}
                      >
                        <button
                          type="button"
                          onMouseEnter={() => setActiveIndex(index)}
                          onClick={() => goTo(item.href)}
                          className={`flex w-full items-start gap-3 px-4 py-2.5 text-left transition ${
                            active ? "bg-accent-soft" : "hover:bg-surface"
                          }`}
                        >
                          <span
                            className={`mt-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                              active
                                ? "bg-white text-primary"
                                : "bg-surface text-muted"
                            }`}
                          >
                            {TYPE_LABELS[item.type]}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-navy">
                              {item.title}
                            </span>
                            {item.subtitle ? (
                              <span className="block truncate text-xs text-muted">
                                {item.subtitle}
                              </span>
                            ) : null}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
