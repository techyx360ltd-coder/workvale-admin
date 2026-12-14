"use client";

import { FormEvent, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  FieldInput,
  FieldLabel,
  FieldTextarea,
} from "@/components/companies/form-fields";
import { CustomSelect } from "@/components/ui/custom-select";
import {
  defaultSecuritySettings,
  demoActiveSessions,
  securityAccessNavGroups,
  ssoProviderOptions,
  type ActiveSessionRow,
  type SecuritySectionId,
  type SecuritySettingsState,
} from "@/lib/demo-security-access";
import { toast } from "@/lib/toast";

export function SecurityAccessPage() {
  const [section, setSection] = useState<SecuritySectionId>("mfa");
  const [settings, setSettings] = useState<SecuritySettingsState>(
    defaultSecuritySettings,
  );
  const [sessions, setSessions] = useState<ActiveSessionRow[]>(demoActiveSessions);
  const [saving, setSaving] = useState(false);

  function patch(partial: Partial<SecuritySettingsState>) {
    setSettings((prev) => ({ ...prev, ...partial }));
  }

  function save(event: FormEvent) {
    event.preventDefault();
    const minLength = Number(settings.passwordMinLength);
    if (!Number.isFinite(minLength) || minLength < 8) {
      toast.error("Password policy", "Minimum length must be at least 8.");
      return;
    }
    setSaving(true);
    window.setTimeout(() => {
      setSaving(false);
      toast.success(
        "Security settings saved",
        "Demo only — values stay in this session until the security API is wired.",
      );
    }, 400);
  }

  function revokeSession(session: ActiveSessionRow) {
    if (session.current) {
      toast.error("Cannot revoke", "This is your current session.");
      return;
    }
    setSessions((prev) => prev.filter((item) => item.id !== session.id));
    toast.success("Session revoked", session.email);
  }

  return (
    <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
          Security & Access Control
        </h1>
        <p className="mt-1.5 text-sm text-muted sm:text-base">
          MFA, password, session, and network policies for the platform. Staff
          roles live under Admin Staff &amp; Roles; events under Audit Logs.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="MFA required"
          value={
            [
              settings.mfaSuperAdmin,
              settings.mfaOrgOwner,
              settings.mfaPayroll,
            ].filter(Boolean).length + " roles"
          }
          hint="Super Admin, Owner, Payroll"
        />
        <StatCard
          label="Active sessions"
          value={String(sessions.length)}
          hint="Platform staff currently signed in"
        />
        <StatCard
          label="Lockout"
          value={`${settings.lockoutAttempts} / ${settings.lockoutMinutes}m`}
          hint="Failed attempts then cooldown"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="h-fit rounded-2xl border border-border bg-white p-4 shadow-[0_8px_24px_rgba(5,28,61,0.04)] xl:sticky xl:top-24">
          <nav aria-label="Security settings" className="space-y-5">
            {securityAccessNavGroups.map((group) => (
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
          <div className="mt-5 space-y-1 border-t border-border pt-4">
            <Link
              href="/admin-staff-roles"
              className="block rounded-xl px-3 py-2 text-sm font-semibold text-primary hover:bg-surface"
            >
              Admin staff & roles
            </Link>
            <Link
              href="/audit-logs"
              className="block rounded-xl px-3 py-2 text-sm font-semibold text-primary hover:bg-surface"
            >
              Audit logs
            </Link>
          </div>
        </aside>

        <form
          onSubmit={save}
          className="min-w-0 rounded-2xl border border-border bg-white p-6 shadow-[0_8px_24px_rgba(5,28,61,0.04)]"
        >
          {section === "mfa" ? (
            <Panel
              title="Multi-factor authentication"
              description="TOTP is required for privileged roles in the MVP bar. Optional for other staff."
            >
              <ToggleField
                label="Super Admin"
                description="Required to sign in to the platform admin app."
                checked={settings.mfaSuperAdmin}
                onChange={(checked) => patch({ mfaSuperAdmin: checked })}
              />
              <ToggleField
                label="Organisation owner"
                description="Required after invite accept for company owners."
                checked={settings.mfaOrgOwner}
                onChange={(checked) => patch({ mfaOrgOwner: checked })}
              />
              <ToggleField
                label="Payroll"
                description="Required for payroll run, lock, and payment status."
                checked={settings.mfaPayroll}
                onChange={(checked) => patch({ mfaPayroll: checked })}
              />
              <ToggleField
                label="Finance"
                description="Recommended for invoice and payout operators."
                checked={settings.mfaFinance}
                onChange={(checked) => patch({ mfaFinance: checked })}
              />
              <ToggleField
                label="Allow optional MFA for other staff"
                description="HR, ops, and support can enable TOTP from their profile."
                checked={settings.mfaOptionalStaff}
                onChange={(checked) => patch({ mfaOptionalStaff: checked })}
              />
            </Panel>
          ) : null}

          {section === "passwords" ? (
            <Panel
              title="Password policy"
              description="Applied when admins and company users set or reset passwords."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <FieldInput
                  id="min-length"
                  label="Minimum length"
                  type="number"
                  value={settings.passwordMinLength}
                  onChange={(value) => patch({ passwordMinLength: value })}
                />
                <FieldInput
                  id="history"
                  label="Remember last N passwords"
                  type="number"
                  value={settings.passwordHistory}
                  onChange={(value) => patch({ passwordHistory: value })}
                />
                <FieldInput
                  id="expiry"
                  label="Expiry (days, 0 = never)"
                  type="number"
                  value={settings.passwordExpiryDays}
                  onChange={(value) => patch({ passwordExpiryDays: value })}
                />
              </div>
              <ToggleField
                label="Upper and lowercase"
                description="Require mixed case."
                checked={settings.passwordRequireMixed}
                onChange={(checked) => patch({ passwordRequireMixed: checked })}
              />
              <ToggleField
                label="Number"
                description="Require at least one digit."
                checked={settings.passwordRequireNumber}
                onChange={(checked) =>
                  patch({ passwordRequireNumber: checked })
                }
              />
              <ToggleField
                label="Symbol"
                description="Require at least one special character."
                checked={settings.passwordRequireSymbol}
                onChange={(checked) =>
                  patch({ passwordRequireSymbol: checked })
                }
              />
            </Panel>
          ) : null}

          {section === "sessions" ? (
            <Panel
              title="Sessions"
              description="Idle timeout and concurrent session limits for platform staff."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <FieldInput
                  id="idle"
                  label="Idle timeout (minutes)"
                  type="number"
                  value={settings.idleTimeoutMinutes}
                  onChange={(value) => patch({ idleTimeoutMinutes: value })}
                />
                <FieldInput
                  id="concurrent"
                  label="Max concurrent sessions"
                  type="number"
                  value={settings.maxConcurrentSessions}
                  onChange={(value) => patch({ maxConcurrentSessions: value })}
                />
              </div>
              <ToggleField
                label="Revoke sessions on password change"
                description="Sign out other devices when a password is reset."
                checked={settings.revokeOnPasswordChange}
                onChange={(checked) =>
                  patch({ revokeOnPasswordChange: checked })
                }
              />

              <div>
                <h3 className="text-sm font-semibold text-navy">
                  Active platform sessions
                </h3>
                <p className="mt-1 text-xs text-muted">
                  Demo list — revoke is local until session APIs exist.
                </p>
                <div className="mt-3 overflow-x-auto rounded-xl border border-border">
                  <table className="min-w-full text-left text-sm">
                    <thead className="bg-surface text-xs font-semibold tracking-wide text-muted uppercase">
                      <tr>
                        <th className="px-4 py-2.5">User</th>
                        <th className="px-4 py-2.5">Device</th>
                        <th className="px-4 py-2.5">IP</th>
                        <th className="px-4 py-2.5">Last active</th>
                        <th className="px-4 py-2.5"> </th>
                      </tr>
                    </thead>
                    <tbody>
                      {sessions.map((session) => (
                        <tr key={session.id} className="border-t border-border">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-navy">
                              {session.userName}
                              {session.current ? (
                                <span className="ml-2 rounded-full bg-[#e8f9ea] px-2 py-0.5 text-[10px] font-semibold text-primary">
                                  You
                                </span>
                              ) : null}
                            </p>
                            <p className="text-xs text-muted">
                              {session.role} · {session.email}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-navy">{session.device}</td>
                          <td className="px-4 py-3">
                            <p className="text-navy">{session.ip}</p>
                            <p className="text-xs text-muted">{session.location}</p>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-navy">
                            {session.lastActive}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => revokeSession(session)}
                              disabled={session.current}
                              className="text-sm font-semibold text-danger hover:underline disabled:cursor-not-allowed disabled:text-muted disabled:no-underline"
                            >
                              Revoke
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </Panel>
          ) : null}

          {section === "lockout" ? (
            <Panel
              title="Lockout & alerts"
              description="Slow brute-force attempts and notify ops of unusual sign-ins."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <FieldInput
                  id="attempts"
                  label="Failed attempts before lock"
                  type="number"
                  value={settings.lockoutAttempts}
                  onChange={(value) => patch({ lockoutAttempts: value })}
                />
                <FieldInput
                  id="lock-minutes"
                  label="Lock duration (minutes)"
                  type="number"
                  value={settings.lockoutMinutes}
                  onChange={(value) => patch({ lockoutMinutes: value })}
                />
              </div>
              <ToggleField
                label="Alert on new device"
                description="Email Super Admins when a platform user signs in from a new device."
                checked={settings.alertOnNewDevice}
                onChange={(checked) => patch({ alertOnNewDevice: checked })}
              />
            </Panel>
          ) : null}

          {section === "network" ? (
            <Panel
              title="Network & IPs"
              description="Optional allowlist for platform admin sign-in. Company apps are not restricted."
            >
              <ToggleField
                label="Enable IP allowlist"
                description="Only listed IPv4 addresses or CIDR ranges can reach /admin login."
                checked={settings.ipAllowlistEnabled}
                onChange={(checked) => patch({ ipAllowlistEnabled: checked })}
              />
              <FieldTextarea
                id="ip-allowlist"
                label="Allowed IPs"
                value={settings.ipAllowlist}
                onChange={(value) => patch({ ipAllowlist: value })}
                placeholder="One per line, e.g. 102.89.23.14 or 10.0.0.0/24"
              />
            </Panel>
          ) : null}

          {section === "sso" ? (
            <Panel
              title="Single sign-on"
              description="Optional SSO for platform staff. Not required for MVP invite/password auth."
            >
              <div>
                <FieldLabel>Provider</FieldLabel>
                <CustomSelect
                  value={settings.ssoProvider}
                  onChange={(value) =>
                    patch({
                      ssoProvider: value,
                      ssoEnabled: value !== "none",
                    })
                  }
                  options={ssoProviderOptions}
                />
              </div>
              <ToggleField
                label="Enable SSO"
                description="Staff with a matching domain can skip password login. Coming soon."
                checked={settings.ssoEnabled}
                onChange={(checked) => patch({ ssoEnabled: checked })}
              />
              <p className="rounded-xl border border-border bg-surface px-4 py-3 text-sm text-muted">
                Google Workspace and Microsoft Entra connectors are catalogued
                under Company Connectors. Platform SSO is a later identity
                milestone.
              </p>
            </Panel>
          ) : null}

          {section === "privacy" ? (
            <Panel
              title="Privacy & retention"
              description="NDPA-aligned defaults for how long security and audit records are kept."
            >
              <ToggleField
                label="NDPA handling mode"
                description="Minimise access logs in exports and require a reason for staff PII lookups."
                checked={settings.ndpaMode}
                onChange={(checked) => patch({ ndpaMode: checked })}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <FieldInput
                  id="audit-retention"
                  label="Audit log retention (days)"
                  type="number"
                  value={settings.auditRetentionDays}
                  onChange={(value) => patch({ auditRetentionDays: value })}
                />
                <FieldInput
                  id="session-retention"
                  label="Session log retention (days)"
                  type="number"
                  value={settings.sessionLogRetentionDays}
                  onChange={(value) =>
                    patch({ sessionLogRetentionDays: value })
                  }
                />
              </div>
            </Panel>
          ) : null}

          <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={() => {
                setSettings(defaultSecuritySettings);
                setSessions(demoActiveSessions);
              }}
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

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight text-navy">{value}</p>
      <p className="mt-2 text-xs font-medium text-muted">{hint}</p>
    </article>
  );
}