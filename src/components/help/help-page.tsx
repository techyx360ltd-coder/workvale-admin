"use client";

import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";
import { BookOpen, Send, Sparkles } from "lucide-react";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { ADMIN_ICON_STROKE } from "@/components/ui/admin-icon";
import { askPlatformHelpAi } from "@/lib/api";

type HelpGuide = {
  id: string;
  category: string;
  title: string;
  summary: string;
  href: string;
  linkLabel: string;
};

const HELP_GUIDES: HelpGuide[] = [
  {
    id: "kyb",
    category: "Companies",
    title: "Reviewing company KYB verification",
    summary:
      "Open Company Verification to inspect submitted CAC/TIN documents, request additional info, or approve a tenant so they move to Verified.",
    href: "/company-verification",
    linkLabel: "Open Company Verification",
  },
  {
    id: "invoices",
    category: "Billing",
    title: "Issuing platform invoices & recording payments",
    summary:
      "Create invoices with optional VAT/tax rate, download PDF copies, send payment reminders, or mark bank-transfer settlements as paid.",
    href: "/platform-invoices",
    linkLabel: "Open Platform Invoices",
  },
  {
    id: "api-keys",
    category: "Developer",
    title: "Auditing & revoking tenant API keys",
    summary:
      "View every tenant's active, expired, and revoked API keys (masked by prefix) and immediately revoke compromised keys.",
    href: "/api-management",
    linkLabel: "Open API Management",
  },
  {
    id: "webhooks",
    category: "Developer",
    title: "Monitoring & retrying failed webhooks",
    summary:
      "Inspect tenant outbound webhook endpoints and recent delivery attempts, check HTTP response codes and errors, and retry failed deliveries.",
    href: "/webhooks",
    linkLabel: "Open Webhooks",
  },
  {
    id: "security",
    category: "Security",
    title: "Managing platform staff sessions & security policy",
    summary:
      "Configure minimum password length and session rules, or revoke any platform staff member's active browser session.",
    href: "/security-access",
    linkLabel: "Open Security & Access",
  },
  {
    id: "reports",
    category: "Reports",
    title: "Exporting platform CSV & PDF reports",
    summary:
      "Use Business, Financial, and Platform Reports to track live KPIs and download CSV/PDF extracts for companies, payments, and audit logs.",
    href: "/business-reports",
    linkLabel: "Open Business Reports",
  },
];

const STARTER_PROMPTS = [
  "How do I revoke a tenant's compromised API key?",
  "Where do I retry a failed tenant webhook delivery?",
  "How do I approve a company's KYB verification?",
  "How do I export a tenant's data for NDPA compliance?",
];

type Message = {
  id: string;
  role: "user" | "assistant" | "error";
  text: string;
  model?: string;
};

export function HelpPage() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [guideSearch, setGuideSearch] = useState("");

  const askMutation = useMutation({
    mutationFn: (q: string) => askPlatformHelpAi(q),
    onSuccess: (res) => {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: res.answer,
          model: res.model,
        },
      ]);
    },
    onError: (err) => {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "error",
          text:
            err instanceof Error
              ? err.message
              : "Could not reach WorkVale AI right now.",
        },
      ]);
    },
  });

  function submitQuestion(text: string) {
    const trimmed = text.trim();
    if (!trimmed || askMutation.isPending) return;
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", text: trimmed },
    ]);
    setQuestion("");
    askMutation.mutate(trimmed);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    submitQuestion(question);
  }

  const filteredGuides = useMemo(() => {
    const q = guideSearch.trim().toLowerCase();
    if (!q) return HELP_GUIDES;
    return HELP_GUIDES.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.summary.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q),
    );
  }, [guideSearch]);

  return (
    <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
          Help Center
        </h1>
        <p className="mt-1.5 text-sm text-muted sm:text-base">
          Ask the AI-powered WorkVale Admin assistant or browse quick
          operational guides.
        </p>
      </div>

      <section className="rounded-2xl border border-border bg-white p-6 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <div className="flex items-center gap-2.5">
          <Sparkles
            className="h-5 w-5 text-primary"
            strokeWidth={ADMIN_ICON_STROKE}
          />
          <div>
            <h2 className="text-base font-semibold text-navy">
              Ask WorkVale AI
            </h2>
            <p className="text-sm text-muted">
              Powered by AI (configured under{" "}
              <Link
                href="/ai-services"
                className="font-semibold text-primary hover:underline"
              >
                AI Services
              </Link>
              ).
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {STARTER_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={askMutation.isPending}
              onClick={() => submitQuestion(prompt)}
              className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-navy hover:border-primary/40 hover:bg-accent-soft disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>

        {messages.length > 0 ? (
          <div className="mt-4 max-h-96 space-y-3 overflow-y-auto rounded-xl border border-border bg-surface/50 p-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-xl px-4 py-3 text-sm whitespace-pre-wrap ${
                  msg.role === "user"
                    ? "ml-auto max-w-2xl bg-primary text-white"
                    : msg.role === "error"
                      ? "max-w-2xl border border-danger/25 bg-danger/5 text-danger"
                      : "max-w-2xl border border-border bg-white text-navy"
                }`}
              >
                <p>{msg.text}</p>
                {msg.model ? (
                  <p className="mt-1.5 font-mono text-[11px] text-muted">
                    {msg.model}
                  </p>
                ) : null}
              </div>
            ))}
            {askMutation.isPending ? (
              <p className="text-xs text-muted">Thinking…</p>
            ) : null}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
          <input
            type="text"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Ask a question about WorkVale Admin…"
            className="h-11 flex-1 rounded-xl border border-border bg-surface px-4 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
          />
          <button
            type="submit"
            disabled={askMutation.isPending || !question.trim()}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-4 w-4" strokeWidth={ADMIN_ICON_STROKE} />
            Ask
          </button>
        </form>
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <BookOpen
              className="h-5 w-5 text-navy"
              strokeWidth={ADMIN_ICON_STROKE}
            />
            <h2 className="text-base font-semibold text-navy">Quick guides</h2>
          </div>
          <label className="relative w-full sm:w-72">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={guideSearch}
              onChange={(event) => setGuideSearch(event.target.value)}
              placeholder="Filter guides…"
              className="h-10 w-full rounded-xl border border-border bg-white pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
          </label>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredGuides.map((guide) => (
            <article
              key={guide.id}
              className="flex flex-col justify-between rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]"
            >
              <div>
                <p className="text-[11px] font-semibold tracking-wide text-primary uppercase">
                  {guide.category}
                </p>
                <h3 className="mt-1 text-base font-semibold text-navy">
                  {guide.title}
                </h3>
                <p className="mt-2 text-sm text-muted">{guide.summary}</p>
              </div>
              <Link
                href={guide.href}
                className="mt-4 inline-flex text-sm font-semibold text-primary hover:underline"
              >
                {guide.linkLabel} →
              </Link>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
