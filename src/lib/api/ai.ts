import { apiFetch } from "./client";

export interface ApiPlatformAiSettings {
  enabled: boolean;
  model: string;
  maxTokens: number;
  temperature: number;
  features: {
    supportDrafting: boolean;
    reportSummaries: boolean;
    helpAssistant: boolean;
  };
}

export interface ApiPlatformAiSettingsResponse {
  provider: "openai";
  configured: boolean;
  keyPreview: string | null;
  baseUrl: string;
  settings: ApiPlatformAiSettings;
}

export interface ApiPlatformAiTestResponse {
  ok: boolean;
  model: string;
  latencyMs: number;
  reply: string;
}

export interface ApiPlatformAiAskResponse {
  answer: string;
  model: string;
  usage: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  } | null;
}

export function getPlatformAiSettings() {
  return apiFetch<ApiPlatformAiSettingsResponse>(
    "/platform/ai/settings",
    { method: "GET" },
    "Unable to load AI Services settings.",
  );
}

export function updatePlatformAiSettings(
  patch: Partial<ApiPlatformAiSettings>,
) {
  return apiFetch<ApiPlatformAiSettingsResponse>(
    "/platform/ai/settings",
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    },
    "Unable to save AI Services settings.",
  );
}

export function testPlatformAiConnection() {
  return apiFetch<ApiPlatformAiTestResponse>(
    "/platform/ai/test",
    { method: "POST" },
    "OpenAI connection test failed.",
  );
}

export function askPlatformHelpAi(question: string) {
  return apiFetch<ApiPlatformAiAskResponse>(
    "/platform/ai/ask",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    },
    "Unable to get an answer from WorkVale AI.",
  );
}
