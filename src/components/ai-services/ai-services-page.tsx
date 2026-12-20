"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { CheckCircle2, RefreshCw, Sparkles, Zap } from "lucide-react";
import { useAdminSession } from "@/components/dashboard/admin-session-provider";
import { ADMIN_ICON_STROKE } from "@/components/ui/admin-icon";
import { CustomSelect } from "@/components/ui/custom-select";
import { Pill } from "@/components/ui/pill";
import { StatCard } from "@/components/ui/stat-card";
import {
  getPlatformAiSettings,
  testPlatformAiConnection,
  updatePlatformAiSettings,
  type ApiPlatformAiSettings,
} from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import { toast } from "@/lib/toast";
import { useQueryErrorToast } from "@/lib/use-query-error-toast";

const MODEL_OPTIONS = [
  { value: "gpt-4o-mini", label: "gpt-4o-mini (Fast & economical)" },
  { value: "gpt-4o", label: "gpt-4o (Balanced)" },
  { value: "gpt-4.1-mini", label: "gpt-4.1-mini" },
  { value: "gpt-4.1", label: "gpt-4.1 (Highest quality)" },
];

export function AiServicesPage() {
  const queryClient = useQueryClient();
  const { can } = useAdminSession();
  const canEdit = can("settings.update");

  const settingsQuery = useQuery({
    queryKey: queryKeys.ai.settings(),
    queryFn: () => getPlatformAiSettings(),
  });
  useQueryErrorToast(settingsQuery.error, "Could not load AI Services");

  const [draft, setDraft] = useState<ApiPlatformAiSettings | null>(null);
  const [lastTest, setLastTest] = useState<{
    model: string;
    latencyMs: number;
    reply: string;
  } | null>(null);

  useEffect(() => {
    if (settingsQuery.data?.settings && !draft) {
      setDraft(settingsQuery.data.settings);
    }
  }, [settingsQuery.data, draft]);

  const saveMutation = useMutation({
    mutationFn: (patch: ApiPlatformAiSettings) =>
      updatePlatformAiSettings(patch),
    onSuccess: (updated) => {
      setDraft(updated.settings);
      void queryClient.invalidateQueries({ queryKey: queryKeys.ai.settings() });
      toast.success("AI settings saved", `Active model: ${updated.settings.model}`);
    },
    onError: (err) => {
      toast.error(
        "Could not save AI settings",
        err instanceof Error ? err.message : "Please try again.",
      );
    },
  });

  const testMutation = useMutation({
    mutationFn: () => testPlatformAiConnection(),
    onSuccess: (result) => {
      setLastTest({
        model: result.model,
        latencyMs: result.latencyMs,
        reply: result.reply,
      });
      toast.success(
        "OpenAI connected",
        `${result.model} responded in ${result.latencyMs} ms`,
      );
    },
    onError: (err) => {
      setLastTest(null);
      toast.error(
        "OpenAI connection failed",
        err instanceof Error ? err.message : "Check OPENAI_API_KEY in backend/.env.",
      );
    },
  });

  const data = settingsQuery.data;
  const active = draft ?? data?.settings ?? null;
  const enabledFeatures = active
    ? Object.values(active.features).filter(Boolean).length
    : 0;

  return (
    <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl">
          <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
            AI Services
          </h1>
          <p className="mt-1.5 text-sm text-muted sm:text-base">
            Manage the OpenAI provider powering WorkVale Admin AI features and
            the Help Center assistant.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void settingsQuery.refetch()}
            disabled={settingsQuery.isFetching}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-3.5 py-2 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${settingsQuery.isFetching ? "animate-spin" : ""}`}
              strokeWidth={ADMIN_ICON_STROKE}
            />
            Refresh
          </button>
          {canEdit ? (
            <button
              type="button"
              onClick={() => testMutation.mutate()}
              disabled={testMutation.isPending || !data?.configured}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-3.5 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Zap className="h-4 w-4" strokeWidth={ADMIN_ICON_STROKE} />
              {testMutation.isPending ? "Testing…" : "Test OpenAI"}
            </button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Provider"
          value="OpenAI"
          hint={data?.baseUrl ?? "https://api.openai.com/v1"}
        />
        <StatCard
          label="API key"
          value={
            settingsQuery.isPending
              ? "—"
              : data?.configured
                ? "Configured"
                : "Not configured"
          }
          hint={
            data?.configured
              ? (data.keyPreview ?? "Loaded from backend env")
              : "Set OPENAI_API_KEY in backend/.env"
          }
          tone={data?.configured ? "success" : "warning"}
        />
        <StatCard
          label="Model"
          value={active?.model ?? "—"}
          hint={active ? `Max ${active.maxTokens} tokens` : undefined}
          tone="info"
        />
        <StatCard
          label="Enabled features"
          value={active ? `${enabledFeatures}/3` : "—"}
          hint={active?.enabled ? "AI Services active" : "AI Services paused"}
        />
      </div>

      {lastTest ? (
        <div className="flex items-center gap-3 rounded-2xl border border-primary/25 bg-accent-soft px-4 py-3 text-sm text-navy">
          <CheckCircle2
            className="h-5 w-5 shrink-0 text-primary"
            strokeWidth={ADMIN_ICON_STROKE}
          />
          <span>
            Last connection test succeeded using{" "}
            <strong className="font-mono">{lastTest.model}</strong> in{" "}
            <strong>{lastTest.latencyMs} ms</strong>.
          </span>
        </div>
      ) : null}

      <section className="rounded-2xl border border-border bg-white p-6 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-2.5">
            <Sparkles
              className="h-5 w-5 text-primary"
              strokeWidth={ADMIN_ICON_STROKE}
            />
            <div>
              <h2 className="text-base font-semibold text-navy">
                OpenAI configuration
              </h2>
              <p className="text-sm text-muted">
                Credentials stay server-side in{" "}
                <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-xs">
                  OPENAI_API_KEY
                </code>
                ; model and feature toggles are saved to the database.
              </p>
            </div>
          </div>
          {data ? (
            <Pill tone={data.configured ? "success" : "warning"}>
              {data.configured ? "Key configured" : "Key missing"}
            </Pill>
          ) : null}
        </div>

        {active ? (
          <div className="mt-5 space-y-6">
            <label className="flex items-center justify-between gap-4 rounded-xl border border-border bg-surface/60 px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-navy">
                  Enable AI Services
                </p>
                <p className="text-xs text-muted">
                  Master switch for OpenAI requests across the admin portal.
                </p>
              </div>
              <input
                type="checkbox"
                checked={active.enabled}
                disabled={!canEdit}
                onChange={(event) =>
                  setDraft({ ...active, enabled: event.target.checked })
                }
                className="h-4 w-4 accent-primary"
              />
            </label>

            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-navy">
                  Default model
                </label>
                <CustomSelect
                  value={active.model}
                  onChange={(value) => setDraft({ ...active, model: value })}
                  options={
                    MODEL_OPTIONS.some((opt) => opt.value === active.model)
                      ? MODEL_OPTIONS
                      : [
                          { value: active.model, label: active.model },
                          ...MODEL_OPTIONS,
                        ]
                  }
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-navy">
                  Max tokens (128 – 4096)
                </label>
                <input
                  type="number"
                  min={128}
                  max={4096}
                  step={64}
                  disabled={!canEdit}
                  value={active.maxTokens}
                  onChange={(event) =>
                    setDraft({
                      ...active,
                      maxTokens: Number(event.target.value) || 1024,
                    })
                  }
                  className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm text-navy outline-none focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15 disabled:opacity-60"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-navy">
                  Temperature (0 – 1)
                </label>
                <input
                  type="number"
                  min={0}
                  max={1}
                  step={0.1}
                  disabled={!canEdit}
                  value={active.temperature}
                  onChange={(event) =>
                    setDraft({
                      ...active,
                      temperature: Number(event.target.value),
                    })
                  }
                  className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm text-navy outline-none focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15 disabled:opacity-60"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                Platform AI features
              </p>
              {(
                [
                  {
                    key: "helpAssistant",
                    title: "Help Center AI assistant",
                    desc: "Answers platform admin questions on the Help page.",
                  },
                  {
                    key: "supportDrafting",
                    title: "Support reply drafting",
                    desc: "Allows AI-assisted replies on Support & Complaints.",
                  },
                  {
                    key: "reportSummaries",
                    title: "Report summaries",
                    desc: "Allows AI narrative summaries on platform reports.",
                  },
                ] as const
              ).map((feature) => (
                <label
                  key={feature.key}
                  className="flex items-center justify-between gap-4 rounded-xl border border-border px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-navy">
                      {feature.title}
                    </p>
                    <p className="text-xs text-muted">{feature.desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={active.features[feature.key]}
                    disabled={!canEdit}
                    onChange={(event) =>
                      setDraft({
                        ...active,
                        features: {
                          ...active.features,
                          [feature.key]: event.target.checked,
                        },
                      })
                    }
                    className="h-4 w-4 accent-primary"
                  />
                </label>
              ))}
            </div>

            {canEdit ? (
              <div className="flex justify-end border-t border-border pt-4">
                <button
                  type="button"
                  disabled={saveMutation.isPending}
                  onClick={() => saveMutation.mutate(active)}
                  className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
                >
                  {saveMutation.isPending ? "Saving…" : "Save AI settings"}
                </button>
              </div>
            ) : null}
          </div>
        ) : (
          <p className="mt-5 text-sm text-muted">Loading AI settings…</p>
        )}
      </section>
    </div>
  );
}
