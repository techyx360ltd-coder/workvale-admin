"use client";

import { FormEvent, useEffect, useState, type ReactNode } from "react";
import { getPlatformSettings, updatePlatformSettings } from "@/lib/api";
import {
  FieldInput,
  FieldLabel,
  FieldTextarea,
} from "@/components/companies/form-fields";
import { CustomSelect } from "@/components/ui/custom-select";
import {
  currencyOptions,
  defaultPlatformSettings,
  localeOptions,
  mailProviderOptions,
  platformSettingsNavGroups,
  ticketPriorityOptions,
  timezoneOptions,
  type PlatformSettingsSectionId,
  type PlatformSettingsState,
} from "@/lib/demo-platform-settings";
import { toast } from "@/lib/toast";

export function PlatformSettingsPage() {
  const [section, setSection] =
    useState<PlatformSettingsSectionId>("identity");
  const [settings, setSettings] = useState<PlatformSettingsState>(
    defaultPlatformSettings,
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void getPlatformSettings()
      .then((data) => {
        setSettings((prev) => ({
          ...prev,
          ...(data as Partial<PlatformSettingsState>),
        }));
      })
      .catch(() => null);
  }, []);

  function patch(partial: Partial<PlatformSettingsState>) {
    setSettings((prev) => ({ ...prev, ...partial }));
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!settings.appName.trim() || !settings.supportEmail.trim()) {
      toast.error("Missing details", "App name and support email are required.");
      return;
    }
    setSaving(true);
    try {
      const updated = await updatePlatformSettings(
        settings as unknown as Record<string, unknown>,
      );
      setSettings((prev) => ({
        ...prev,
        ...(updated as Partial<PlatformSettingsState>),
      }));
      toast.success("Settings saved", "Platform settings have been updated.");
    } catch (error) {
      toast.error(
        "Save failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
          Platform Settings
        </h1>
        <p className="mt-1.5 text-sm text-muted sm:text-base">
          Configure WorkVale identity, regional defaults, email, billing, and
          operational flags for the admin platform.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="h-fit rounded-2xl border border-border bg-white p-4 shadow-[0_8px_24px_rgba(5,28,61,0.04)] xl:sticky xl:top-24">
          <nav aria-label="Platform settings" className="space-y-5">
            {platformSettingsNavGroups.map((group) => (
              <div key={group.id}>
                <p className="px-2 text-[11px] font-semibold tracking-wide text-muted uppercase">
                  {group.label}
                </p>
                <ul className="mt-2 space-y-1">
                  {group.items.map((item) => {
                    const active = section === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => setSection(item.id)}
                          className={`w-full rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${
                            active
                              ? "bg-primary text-white"
                              : "text-navy hover:bg-surface"
                          }`}
                        >
                          {item.label}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </aside>

        <form
          onSubmit={save}
          className="min-w-0 rounded-2xl border border-border bg-white p-6 shadow-[0_8px_24px_rgba(5,28,61,0.04)]"
        >
          {section === "identity" ? (
            <Panel
              title="Platform identity"
              description="How WorkVale identifies itself in the admin app, emails, and invoices."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <FieldInput
                  id="app-name"
                  label="Product name"
                  required
                  value={settings.appName}
                  onChange={(value) => patch({ appName: value })}
                />
                <FieldInput
                  id="legal-name"
                  label="Legal name"
                  value={settings.legalName}
                  onChange={(value) => patch({ legalName: value })}
                />
                <FieldInput
                  id="support-email"
                  label="Support email"
                  required
                  type="email"
                  value={settings.supportEmail}
                  onChange={(value) => patch({ supportEmail: value })}
                />
                <FieldInput
                  id="support-phone"
                  label="Support phone"
                  value={settings.supportPhone}
                  onChange={(value) => patch({ supportPhone: value })}
                />
              </div>
              <FieldInput
                id="website"
                label="Website"
                value={settings.website}
                onChange={(value) => patch({ website: value })}
              />
            </Panel>
          ) : null}

          {section === "branding" ? (
            <Panel
              title="Branding"
              description="Colours and logo used on the admin shell and system emails."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <ColorField
                  id="primary-colour"
                  label="Primary colour"
                  value={settings.primaryColour}
                  onChange={(value) => patch({ primaryColour: value })}
                />
                <ColorField
                  id="secondary-colour"
                  label="Navy / secondary"
                  value={settings.secondaryColour}
                  onChange={(value) => patch({ secondaryColour: value })}
                />
              </div>
              <FieldInput
                id="logo-url"
                label="Logo URL"
                value={settings.logoUrl}
                onChange={(value) => patch({ logoUrl: value })}
                placeholder="/workvale-logo.png"
              />
              <div className="flex items-center gap-4 rounded-xl border border-border bg-surface px-4 py-3">
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-xl text-xs font-bold text-white"
                  style={{ backgroundColor: settings.primaryColour }}
                >
                  WV
                </div>
                <div>
                  <p className="text-sm font-semibold text-navy">
                    {settings.appName} preview
                  </p>
                  <p className="text-xs text-muted">
                    Buttons and badges use the primary colour.
                  </p>
                </div>
              </div>
            </Panel>
          ) : null}

          {section === "regional" ? (
            <Panel
              title="Regional"
              description="Default timezone, locale, and currency for platform-generated dates and amounts."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel>Timezone</FieldLabel>
                  <CustomSelect
                    value={settings.timezone}
                    onChange={(value) => patch({ timezone: value })}
                    options={timezoneOptions}
                  />
                </div>
                <div>
                  <FieldLabel>Locale</FieldLabel>
                  <CustomSelect
                    value={settings.locale}
                    onChange={(value) => patch({ locale: value })}
                    options={localeOptions}
                  />
                </div>
                <div>
                  <FieldLabel>Currency</FieldLabel>
                  <CustomSelect
                    value={settings.currency}
                    onChange={(value) => patch({ currency: value })}
                    options={currencyOptions}
                  />
                </div>
                <FieldInput
                  id="date-format"
                  label="Date format"
                  value={settings.dateFormat}
                  onChange={(value) => patch({ dateFormat: value })}
                />
              </div>
            </Panel>
          ) : null}

          {section === "invites" ? (
            <Panel
              title="Invites & sessions"
              description="Invite lifetime and JWT session length. Secrets stay in environment variables."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <FieldInput
                  id="invite-expiry"
                  label="Invite expiry (hours)"
                  type="number"
                  value={settings.inviteExpiryHours}
                  onChange={(value) => patch({ inviteExpiryHours: value })}
                />
                <FieldInput
                  id="session-minutes"
                  label="Access token (minutes)"
                  type="number"
                  value={settings.sessionMinutes}
                  onChange={(value) => patch({ sessionMinutes: value })}
                />
                <FieldInput
                  id="refresh-days"
                  label="Refresh token (days)"
                  type="number"
                  value={settings.refreshDays}
                  onChange={(value) => patch({ refreshDays: value })}
                />
                <FieldInput
                  id="invite-url"
                  label="Invite accept base URL"
                  value={settings.inviteAcceptBaseUrl}
                  onChange={(value) => patch({ inviteAcceptBaseUrl: value })}
                />
              </div>
              <ToggleField
                label="Require MFA for Super Admins"
                description="Matches the MVP bar: MFA for Super Admin, Org Owner, and Payroll."
                checked={settings.requireAdminMfa}
                onChange={(checked) => patch({ requireAdminMfa: checked })}
              />
            </Panel>
          ) : null}

          {section === "email" ? (
            <Panel
              title="Transactional email"
              description="From identity for invites, billing notices, and password resets. Provider tokens stay in env."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <FieldLabel>Provider</FieldLabel>
                  <CustomSelect
                    value={settings.mailProvider}
                    onChange={(value) => patch({ mailProvider: value })}
                    options={mailProviderOptions}
                  />
                </div>
                <FieldInput
                  id="mail-from-name"
                  label="From name"
                  value={settings.mailFromName}
                  onChange={(value) => patch({ mailFromName: value })}
                />
                <FieldInput
                  id="mail-from-address"
                  label="From address"
                  type="email"
                  value={settings.mailFromAddress}
                  onChange={(value) => patch({ mailFromAddress: value })}
                />
                <FieldInput
                  id="mail-bounce"
                  label="Bounce address"
                  type="email"
                  value={settings.mailBounceAddress}
                  onChange={(value) => patch({ mailBounceAddress: value })}
                />
              </div>
            </Panel>
          ) : null}

          {section === "support" ? (
            <Panel
              title="Support defaults"
              description="Defaults applied when companies open tickets from the company app."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel>Default priority</FieldLabel>
                  <CustomSelect
                    value={settings.defaultTicketPriority}
                    onChange={(value) =>
                      patch({ defaultTicketPriority: value })
                    }
                    options={ticketPriorityOptions}
                  />
                </div>
                <FieldInput
                  id="sla-hours"
                  label="First-response SLA (hours)"
                  type="number"
                  value={settings.defaultTicketSlaHours}
                  onChange={(value) => patch({ defaultTicketSlaHours: value })}
                />
              </div>
              <FieldTextarea
                id="support-note"
                label="Internal ops note"
                value={settings.supportOpsNote}
                onChange={(value) => patch({ supportOpsNote: value })}
                placeholder="Optional playbook note for the support team"
              />
            </Panel>
          ) : null}

          {section === "billing" ? (
            <Panel
              title="Billing defaults"
              description="Invoice numbering and tax applied to new platform invoices."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <FieldInput
                  id="invoice-prefix"
                  label="Invoice prefix"
                  value={settings.invoicePrefix}
                  onChange={(value) => patch({ invoicePrefix: value })}
                />
                <FieldInput
                  id="payment-terms"
                  label="Payment terms (days)"
                  type="number"
                  value={settings.paymentTermsDays}
                  onChange={(value) => patch({ paymentTermsDays: value })}
                />
                <FieldInput
                  id="tax-label"
                  label="Tax label"
                  value={settings.taxLabel}
                  onChange={(value) => patch({ taxLabel: value })}
                />
                <FieldInput
                  id="tax-percent"
                  label="Tax percent"
                  type="number"
                  value={settings.taxPercent}
                  onChange={(value) => patch({ taxPercent: value })}
                />
              </div>

              <div className="mt-6 border-t border-border pt-6">
                <h3 className="text-sm font-semibold text-navy">
                  Platform Invoice Issuer Details
                </h3>
                <p className="mt-1 text-xs text-muted">
                  Printed on PDF invoices sent to companies. Blank fields fall
                  back to server environment variables.
                </p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <FieldInput
                    id="issuer-name"
                    label="Issuer name"
                    value={settings.invoiceIssuerName}
                    onChange={(value) => patch({ invoiceIssuerName: value })}
                  />
                  <FieldInput
                    id="issuer-email"
                    label="Issuer billing email"
                    type="email"
                    value={settings.invoiceIssuerEmail}
                    onChange={(value) => patch({ invoiceIssuerEmail: value })}
                  />
                  <FieldInput
                    id="issuer-reg"
                    label="Registration / RC number"
                    value={settings.invoiceIssuerRegistrationNumber}
                    onChange={(value) =>
                      patch({ invoiceIssuerRegistrationNumber: value })
                    }
                  />
                  <FieldInput
                    id="issuer-address"
                    label="Issuer address"
                    value={settings.invoiceIssuerAddress}
                    onChange={(value) => patch({ invoiceIssuerAddress: value })}
                  />
                </div>
              </div>

              <div className="mt-6 border-t border-border pt-6">
                <h3 className="text-sm font-semibold text-navy">
                  Billing Scheduler & Reminder Times
                </h3>
                <p className="mt-1 text-xs text-muted">
                  Controls when daily overdue invoice and subscription checks
                  run (UTC hour 0–23).
                </p>
                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  <FieldInput
                    id="billing-check-hour"
                    label="Daily check hour (UTC, 0–23)"
                    type="number"
                    value={String(settings.platformBillingCheckHour)}
                    onChange={(value) =>
                      patch({
                        platformBillingCheckHour: Math.min(
                          23,
                          Math.max(0, Number(value) || 0),
                        ),
                      })
                    }
                  />
                  <FieldInput
                    id="invoice-reminder-days"
                    label="Invoice reminder lead (days)"
                    type="number"
                    value={String(settings.platformInvoiceReminderDays)}
                    onChange={(value) =>
                      patch({
                        platformInvoiceReminderDays: Math.min(
                          30,
                          Math.max(0, Number(value) || 0),
                        ),
                      })
                    }
                  />
                  <FieldInput
                    id="subscription-reminder-days"
                    label="Subscription reminder lead (days)"
                    type="number"
                    value={String(settings.subscriptionReminderDays)}
                    onChange={(value) =>
                      patch({
                        subscriptionReminderDays: Math.min(
                          60,
                          Math.max(0, Number(value) || 0),
                        ),
                      })
                    }
                  />
                </div>
              </div>
            </Panel>
          ) : null}

          {section === "operations" ? (
            <Panel
              title="Maintenance & flags"
              description="Operational switches. Maintenance mode blocks company logins except Super Admin."
            >
              <ToggleField
                label="Maintenance mode"
                description="Show a maintenance screen on company apps. Admin remains available."
                checked={settings.maintenanceMode}
                onChange={(checked) => patch({ maintenanceMode: checked })}
              />
              <ToggleField
                label="Allow new companies"
                description="Super Admins can still create organisations from the admin app."
                checked={settings.allowNewCompanies}
                onChange={(checked) => patch({ allowNewCompanies: checked })}
              />
              <ToggleField
                label="Self-serve company signup"
                description="Public registration is off for MVP; keep disabled until the waitlist is ready."
                checked={settings.allowSelfServeSignup}
                onChange={(checked) => patch({ allowSelfServeSignup: checked })}
              />
              <ToggleField
                label="AI assistant features"
                description="Surfaces AI recruitment and usage modules where they exist."
                checked={settings.enableAiAssist}
                onChange={(checked) => patch({ enableAiAssist: checked })}
              />
            </Panel>
          ) : null}

          <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={() => setSettings(defaultPlatformSettings)}
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              Reset demo defaults
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Panel({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-navy">{title}</h2>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </div>
      {children}
    </div>
  );
}

function ColorField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="color"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-11 w-12 cursor-pointer rounded-xl border border-border bg-white p-1"
        />
        <input
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-white px-3 text-sm text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
        />
      </div>
    </div>
  );
}

function ToggleField({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-border bg-surface px-4 py-3">
      <span>
        <span className="block text-sm font-semibold text-navy">{label}</span>
        <span className="mt-0.5 block text-xs text-muted">{description}</span>
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-1 h-4 w-4 rounded border-border text-primary focus:ring-primary"
      />
    </label>
  );
}