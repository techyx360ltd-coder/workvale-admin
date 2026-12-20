"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Dispatch,
  FormEvent,
  SetStateAction,
  useEffect,
  useState,
} from "react";
import { Stepper } from "@/components/ui/stepper";
import {
  FieldInput,
  FieldSelect,
  FieldTextarea,
  NoteCard,
  SectionIntro,
} from "@/components/companies/form-fields";
import {
  accountStatusOptions,
  allowAccessOptions,
  billingCycleOptions,
  businessTypeOptions,
  citiesForNigeriaState,
  countryOptions,
  industryOptions,
  initialAddCompanyForm,
  initialSubscriptionStatusOptions,
  nigeriaStateOptions,
  subscriptionPlanOptions,
  trialPeriodOptions,
  addCompanySteps,
  verificationStatusOptions,
  type AddCompanyFormState,
} from "@/lib/add-company-options";
import {
  createOrganisation,
  getOrganisation,
  listBusinessCategories,
  listSubscriptionPlans,
  publishOrganisation,
  saveOrganisationDraft,
  type ApiBusinessCategory,
} from "@/lib/api";
import { uploadPlatformIntegrationLogo } from "@/lib/integration-logo-upload";
import {
  mapAddCompanyFormToDraftPayload,
  mapAddCompanyFormToPayload,
  mapOrganisationToAddCompanyForm,
} from "@/lib/map-organisation";
import { toast } from "@/lib/toast";

function updateField<K extends keyof AddCompanyFormState>(
  setForm: Dispatch<SetStateAction<AddCompanyFormState>>,
  key: K,
  value: AddCompanyFormState[K],
) {
  setForm((prev) => ({ ...prev, [key]: value }));
}

function setCountry(
  setForm: Dispatch<SetStateAction<AddCompanyFormState>>,
  country: string,
) {
  setForm((prev) => ({
    ...prev,
    country,
    state: "",
    city: "",
  }));
}

function setState(
  setForm: Dispatch<SetStateAction<AddCompanyFormState>>,
  state: string,
) {
  setForm((prev) => ({
    ...prev,
    state,
    city: "",
  }));
}

type AddCompanyWizardProps = {
  draftId?: string;
};

export function AddCompanyWizard({
  draftId: initialDraftId,
}: AddCompanyWizardProps) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<AddCompanyFormState>(initialAddCompanyForm);
  const [draftId, setDraftId] = useState<string | undefined>(initialDraftId);
  const [submitting, setSubmitting] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [loadingDraft, setLoadingDraft] = useState(Boolean(initialDraftId));
  const [categories, setCategories] = useState<ApiBusinessCategory[]>([]);
  const [industryChoices, setIndustryChoices] = useState<string[]>([
    ...industryOptions,
  ]);
  const [planChoices, setPlanChoices] = useState<string[]>([
    ...subscriptionPlanOptions,
  ]);
  const [logoUploading, setLogoUploading] = useState(false);
  const isNigeria = form.country === "Nigeria";
  const cityOptions = isNigeria ? citiesForNigeriaState(form.state) : [];

  useEffect(() => {
    void listBusinessCategories({ status: "active" })
      .then((rows) => {
        setCategories(rows);
        const names = rows.map((category) => category.name);
        if (names.length > 0) setIndustryChoices(names);
      })
      .catch(() => {
        // Keep static industry fallbacks if categories cannot load.
      });
    void listSubscriptionPlans({ status: "active" })
      .then((plans) => {
        const names = plans.map((plan) => plan.name).filter(Boolean);
        if (names.length > 0) setPlanChoices(names);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!initialDraftId) return;
    let cancelled = false;
    setLoadingDraft(true);
    void getOrganisation(initialDraftId)
      .then((organisation) => {
        if (cancelled) return;
        if (organisation.status !== "draft") {
          toast.info(
            "Not a draft",
            "Opening the company profile instead of the draft wizard.",
          );
          router.replace(`/companies/${organisation.id}`);
          return;
        }
        setForm(mapOrganisationToAddCompanyForm(organisation));
        setDraftId(organisation.id);
        const savedStep = organisation.draftMeta?.wizardStep;
        if (savedStep && savedStep >= 1 && savedStep <= 5) {
          setStep(savedStep);
        }
      })
      .catch((error) => {
        if (cancelled) return;
        toast.error(
          "Draft unavailable",
          error instanceof Error ? error.message : "Could not load draft.",
        );
        router.replace("/companies/new");
      })
      .finally(() => {
        if (!cancelled) setLoadingDraft(false);
      });

    return () => {
      cancelled = true;
    };
  }, [initialDraftId, router]);

  function validateStep(current: number): string | null {
    if (current === 1) {
      if (
        !form.companyName ||
        !form.registrationNumber ||
        !form.businessType ||
        !form.industry ||
        !form.companyEmail ||
        !form.companyPhone ||
        !form.country ||
        !form.state ||
        !form.city ||
        !form.businessAddress
      ) {
        return "Please complete all required company information fields.";
      }
    }
    if (current === 2) {
      if (
        !form.adminFirstName ||
        !form.adminLastName ||
        !form.adminEmail ||
        !form.adminPhone ||
        !form.adminJobTitle
      ) {
        return "Please complete all required administrator fields.";
      }
    }
    if (current === 3) {
      if (
        !form.subscriptionPlan ||
        !form.billingCycle ||
        !form.subscriptionStartDate
      ) {
        return "Please complete the required subscription fields.";
      }
    }
    return null;
  }

  function goNext() {
    const error = validateStep(step);
    if (error) {
      toast.error("Missing details", error);
      return;
    }
    setStep((value) => Math.min(5, value + 1));
  }

  function goBack() {
    setStep((value) => Math.max(1, value - 1));
  }

  async function saveDraft() {
    setSavingDraft(true);
    try {
      const result = await saveOrganisationDraft(
        mapAddCompanyFormToDraftPayload(form, step),
        draftId,
      );
      setDraftId(result.organisation.id);
      router.replace(`/companies/new?draftId=${result.organisation.id}`);
      toast.success(
        "Draft saved",
        `${result.organisation.name} is saved as a draft.`,
      );
    } catch (error) {
      toast.error(
        "Draft failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSavingDraft(false);
    }
  }

  async function createCompany(event?: FormEvent) {
    event?.preventDefault();
    // Only the final step may create the company (and send the admin invite).
    if (step !== 5) return;
    const error = validateStep(1) || validateStep(2) || validateStep(3);
    if (error) {
      toast.error("Cannot create company", error);
      return;
    }

    setSubmitting(true);
    try {
      const payload = mapAddCompanyFormToPayload(form);
      const result = draftId
        ? await publishOrganisation(draftId, payload)
        : await createOrganisation(payload);
      const inviteHint = form.sendInvite
        ? `Invitation queued for ${form.adminEmail}.`
        : `${result.organisation.name} is ready.`;
      const inviteUrl = result.adminInvite?.inviteUrl;
      toast.success(
        draftId ? "Company published" : "Company created",
        inviteUrl ? `${inviteHint} Invite link ready for testing.` : inviteHint,
      );
      router.push(`/companies/${result.organisation.id}`);
    } catch (error) {
      toast.error(
        "Create failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loadingDraft) {
    return (
      <div className="px-6 pt-8 pb-8 lg:px-8">
        <div className="rounded-2xl border border-border bg-white p-8 text-center text-sm text-muted shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          Loading draft…
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
          {draftId ? "Continue Company Draft" : "Add New Company"}
        </h1>
        <p className="mt-1.5 text-sm text-muted sm:text-base">
          {draftId
            ? "Resume this draft, then publish when ready."
            : "Create a company account on Workvale."}
        </p>
      </div>

      <form
        onSubmit={createCompany}
        className="grid gap-6 xl:grid-cols-[260px_minmax(0,1fr)]"
      >
        <aside className="h-fit rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)] xl:sticky xl:top-24">
          <Stepper
            steps={addCompanySteps}
            currentStep={step}
            onStepSelect={(next) => {
              if (next <= step) {
                setStep(next);
                return;
              }
              for (let i = 1; i < next; i += 1) {
                const error = validateStep(i);
                if (error) {
                  toast.error("Complete earlier steps", error);
                  setStep(i);
                  return;
                }
              }
              setStep(next);
            }}
          />
        </aside>

        <div className="space-y-6">
          <div className="rounded-2xl border border-border bg-white p-6 shadow-[0_8px_24px_rgba(5,28,61,0.04)] sm:p-8">
            {step === 1 ? (
              <section>
                <SectionIntro
                  eyebrow="Business Details"
                  title="Basic Company Details"
                  description="Provide the official business information of the company you want to register on Workvale."
                />
                <div className="grid gap-4 md:grid-cols-2">
                  <FieldInput
                    id="companyName"
                    label="Company Name"
                    required
                    value={form.companyName}
                    onChange={(v) => updateField(setForm, "companyName", v)}
                    placeholder="Enter registered company name"
                  />
                  <FieldInput
                    id="tradingName"
                    label="Trading Name"
                    value={form.tradingName}
                    onChange={(v) => updateField(setForm, "tradingName", v)}
                    placeholder="Enter business or brand name (if different)"
                  />
                  <FieldInput
                    id="registrationNumber"
                    label="Company Registration Number"
                    required
                    value={form.registrationNumber}
                    onChange={(v) => updateField(setForm, "registrationNumber", v)}
                    placeholder="Enter CAC registration number"
                  />
                  <FieldSelect
                    label="Business Type"
                    required
                    value={form.businessType}
                    onChange={(v) => updateField(setForm, "businessType", v)}
                    options={businessTypeOptions}
                    placeholder="Select business type"
                  />
                  <FieldSelect
                    label="Industry"
                    required
                    value={form.industry}
                    onChange={(v) => {
                      const match = categories.find((c) => c.name === v);
                      setForm((prev) => ({
                        ...prev,
                        industry: v,
                        businessCategoryId: match?.id ?? "",
                      }));
                    }}
                    options={industryChoices}
                    placeholder="Select industry"
                  />
                  <FieldInput
                    id="companyEmail"
                    label="Company Email Address"
                    required
                    type="email"
                    value={form.companyEmail}
                    onChange={(v) => updateField(setForm, "companyEmail", v)}
                    placeholder="Enter official company email"
                  />
                  <FieldInput
                    id="companyPhone"
                    label="Company Phone Number"
                    required
                    value={form.companyPhone}
                    onChange={(v) => updateField(setForm, "companyPhone", v)}
                    placeholder="Enter business phone number"
                  />
                  <FieldInput
                    id="website"
                    label="Website"
                    value={form.website}
                    onChange={(v) => updateField(setForm, "website", v)}
                    placeholder="https://www.example.com"
                  />
                  <FieldSelect
                    label="Country"
                    required
                    value={form.country}
                    onChange={(v) => setCountry(setForm, v)}
                    options={countryOptions}
                    placeholder="Select country"
                  />
                  {isNigeria ? (
                    <FieldSelect
                      label="State"
                      required
                      value={form.state}
                      onChange={(v) => setState(setForm, v)}
                      options={nigeriaStateOptions}
                      placeholder="Select state"
                    />
                  ) : (
                    <FieldInput
                      id="state"
                      label="State / Region"
                      required
                      value={form.state}
                      onChange={(v) => setState(setForm, v)}
                      placeholder="Enter state or region"
                    />
                  )}
                  {isNigeria ? (
                    <FieldSelect
                      label="City"
                      required
                      value={form.city}
                      onChange={(v) => updateField(setForm, "city", v)}
                      options={cityOptions}
                      placeholder={
                        form.state ? "Select city" : "Select a state first"
                      }
                      disabled={!form.state}
                    />
                  ) : (
                    <FieldInput
                      id="city"
                      label="City"
                      required
                      value={form.city}
                      onChange={(v) => updateField(setForm, "city", v)}
                      placeholder="Enter city"
                    />
                  )}
                  <div className="md:col-span-2">
                    <FieldTextarea
                      id="businessAddress"
                      label="Business Address"
                      required
                      value={form.businessAddress}
                      onChange={(v) => updateField(setForm, "businessAddress", v)}
                      placeholder="Enter full business address"
                    />
                  </div>
                </div>
              </section>
            ) : null}

            {step === 2 ? (
              <section>
                <SectionIntro
                  eyebrow="Account Administration"
                  title="Company Administrator"
                  description="Add the person responsible for managing the company's Workvale workspace."
                />
                <div className="grid gap-4 md:grid-cols-2">
                  <FieldInput
                    id="adminFirstName"
                    label="First Name"
                    required
                    value={form.adminFirstName}
                    onChange={(v) => updateField(setForm, "adminFirstName", v)}
                    placeholder="Enter first name"
                  />
                  <FieldInput
                    id="adminLastName"
                    label="Last Name"
                    required
                    value={form.adminLastName}
                    onChange={(v) => updateField(setForm, "adminLastName", v)}
                    placeholder="Enter last name"
                  />
                  <FieldInput
                    id="adminEmail"
                    label="Work Email Address"
                    required
                    type="email"
                    value={form.adminEmail}
                    onChange={(v) => updateField(setForm, "adminEmail", v)}
                    placeholder="Enter administrator's email"
                  />
                  <FieldInput
                    id="adminPhone"
                    label="Phone Number"
                    required
                    value={form.adminPhone}
                    onChange={(v) => updateField(setForm, "adminPhone", v)}
                    placeholder="Enter phone number"
                  />
                  <div className="md:col-span-2">
                    <FieldInput
                      id="adminJobTitle"
                      label="Job Title"
                      required
                      value={form.adminJobTitle}
                      onChange={(v) => updateField(setForm, "adminJobTitle", v)}
                      placeholder="e.g. Managing Director, HR Manager"
                    />
                  </div>
                </div>

                <div className="mt-6 rounded-xl border border-border bg-surface p-4">
                  <label className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={form.sendInvite}
                      onChange={(event) =>
                        updateField(setForm, "sendInvite", event.target.checked)
                      }
                      className="mt-1 h-4 w-4 rounded border-border text-primary focus:ring-primary"
                    />
                    <span>
                      <span className="block text-sm font-semibold text-navy">
                        Send account invitation to this administrator
                      </span>
                      <span className="mt-1 block text-sm text-muted">
                        The administrator will receive an email invitation to set up
                        their password and access the company&apos;s Workvale
                        workspace.
                      </span>
                    </span>
                  </label>
                </div>
              </section>
            ) : null}

            {step === 3 ? (
              <section>
                <SectionIntro
                  eyebrow="Plan Configuration"
                  title="Assign Subscription Plan"
                  description="Select the Workvale subscription plan that will apply to this company."
                />
                <div className="grid gap-4 md:grid-cols-2">
                  <FieldSelect
                    label="Subscription Plan"
                    required
                    value={form.subscriptionPlan}
                    onChange={(v) =>
                      setForm((prev) => ({
                        ...prev,
                        subscriptionPlan: v,
                        ...(v === "Free Trial"
                          ? {
                              initialSubscriptionStatus: "Trial",
                              trialPeriod:
                                prev.trialPeriod === "No trial"
                                  ? "14 days"
                                  : prev.trialPeriod,
                              employeeAllowance:
                                prev.employeeAllowance || "10",
                            }
                          : {}),
                      }))
                    }
                    options={planChoices}
                    placeholder="Select subscription plan"
                  />
                  <FieldSelect
                    label="Billing Cycle"
                    required
                    value={form.billingCycle}
                    onChange={(v) => updateField(setForm, "billingCycle", v)}
                    options={billingCycleOptions}
                    placeholder="Select billing cycle"
                  />
                  <FieldInput
                    id="subscriptionStartDate"
                    label="Subscription Start Date"
                    required
                    type="date"
                    value={form.subscriptionStartDate}
                    onChange={(v) =>
                      updateField(setForm, "subscriptionStartDate", v)
                    }
                  />
                  <FieldSelect
                    label="Trial Period"
                    value={form.trialPeriod}
                    onChange={(v) => updateField(setForm, "trialPeriod", v)}
                    options={trialPeriodOptions}
                    placeholder="Select trial duration"
                  />
                  <FieldInput
                    id="employeeAllowance"
                    label="Initial Employee Allowance"
                    value={form.employeeAllowance}
                    onChange={(v) => updateField(setForm, "employeeAllowance", v)}
                    placeholder="Enter employee limit"
                  />
                  <FieldSelect
                    label="Initial Subscription Status"
                    value={form.initialSubscriptionStatus}
                    onChange={(v) =>
                      updateField(setForm, "initialSubscriptionStatus", v)
                    }
                    options={initialSubscriptionStatusOptions}
                  />
                </div>
                <div className="mt-6">
                  <NoteCard>
                    The selected plan determines the company&apos;s available
                    features, employee allowance and subscription pricing. Any
                    custom pricing or additional allowances should be configured
                    separately.
                  </NoteCard>
                </div>
              </section>
            ) : null}

            {step === 4 ? (
              <section>
                <SectionIntro
                  eyebrow="Workspace Customisation"
                  title="Company Branding"
                  description="Configure the company's visual identity within its Workvale workspace."
                />
                <p className="mb-4 text-sm text-muted">
                  Branding is optional and can be completed later.
                </p>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="md:col-span-2">
                    <label className="mb-1.5 block text-sm font-semibold text-navy">
                      Company Logo
                    </label>
                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface px-4 py-8 text-center transition hover:border-primary/40">
                      <span className="text-sm font-semibold text-navy">
                        {logoUploading
                          ? "Uploading logo…"
                          : form.logoFileName || "Upload company logo"}
                      </span>
                      <span className="mt-1 text-xs text-muted">
                        Upload a PNG, JPG or WebP file (max 5MB). Recommended
                        dimensions: 500 × 500px.
                      </span>
                      <input
                        type="file"
                        accept=".png,.jpg,.jpeg,.webp"
                        disabled={logoUploading}
                        className="hidden"
                        onChange={async (event) => {
                          const file = event.target.files?.[0];
                          if (!file) return;
                          setLogoUploading(true);
                          try {
                            const uploaded =
                              await uploadPlatformIntegrationLogo(file);
                            setForm((prev) => ({
                              ...prev,
                              logoFileName: file.name,
                              logoUrl: uploaded.url,
                            }));
                            toast.success("Logo uploaded", file.name);
                          } catch (err) {
                            toast.error(
                              "Logo upload failed",
                              err instanceof Error
                                ? err.message
                                : "Please try again.",
                            );
                          } finally {
                            setLogoUploading(false);
                          }
                        }}
                      />
                    </label>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-navy">
                      Primary Brand Colour
                    </label>
                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        value={form.primaryColour}
                        onChange={(event) =>
                          updateField(setForm, "primaryColour", event.target.value)
                        }
                        className="h-11 w-14 cursor-pointer rounded-lg border border-border bg-white p-1"
                      />
                      <input
                        type="text"
                        value={form.primaryColour}
                        onChange={(event) =>
                          updateField(setForm, "primaryColour", event.target.value)
                        }
                        className="h-11 flex-1 rounded-xl border border-border bg-white px-3 text-sm text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-navy">
                      Secondary Brand Colour
                    </label>
                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        value={form.secondaryColour}
                        onChange={(event) =>
                          updateField(
                            setForm,
                            "secondaryColour",
                            event.target.value,
                          )
                        }
                        className="h-11 w-14 cursor-pointer rounded-lg border border-border bg-white p-1"
                      />
                      <input
                        type="text"
                        value={form.secondaryColour}
                        onChange={(event) =>
                          updateField(
                            setForm,
                            "secondaryColour",
                            event.target.value,
                          )
                        }
                        className="h-11 flex-1 rounded-xl border border-border bg-white px-3 text-sm text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                      />
                    </div>
                  </div>
                  <div className="md:col-span-2">
                    <FieldInput
                      id="workspaceName"
                      label="Workspace Name"
                      value={form.workspaceName}
                      onChange={(v) => updateField(setForm, "workspaceName", v)}
                      placeholder="Enter workspace display name"
                    />
                  </div>
                </div>
              </section>
            ) : null}

            {step === 5 ? (
              <section className="space-y-6">
                <SectionIntro
                  eyebrow="Account Configuration"
                  title="Verification & Access"
                  description="Configure the company's initial verification and account settings."
                />
                <div className="grid gap-4 md:grid-cols-3">
                  <FieldSelect
                    label="Verification Status"
                    value={form.verificationStatus}
                    onChange={(v) =>
                      updateField(setForm, "verificationStatus", v)
                    }
                    options={verificationStatusOptions}
                  />
                  <FieldSelect
                    label="Account Status"
                    value={form.accountStatus}
                    onChange={(v) => updateField(setForm, "accountStatus", v)}
                    options={accountStatusOptions}
                  />
                  <FieldSelect
                    label="Allow Company Access"
                    value={form.allowCompanyAccess}
                    onChange={(v) =>
                      updateField(setForm, "allowCompanyAccess", v)
                    }
                    options={allowAccessOptions}
                  />
                </div>
                <NoteCard>
                  New companies start as Unverified. Choose Pending review only
                  when registration documents have actually been submitted for
                  review.
                </NoteCard>

                <div className="rounded-xl border border-border bg-surface p-4">
                  <h3 className="text-sm font-semibold text-navy">Review summary</h3>
                  <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-muted">Company</dt>
                      <dd className="font-medium text-navy">
                        {form.companyName || "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted">Administrator</dt>
                      <dd className="font-medium text-navy">
                        {form.adminFirstName || form.adminLastName
                          ? `${form.adminFirstName} ${form.adminLastName}`.trim()
                          : "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted">Plan</dt>
                      <dd className="font-medium text-navy">
                        {form.subscriptionPlan
                          ? `${form.subscriptionPlan} · ${form.billingCycle || "—"}`
                          : "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted">Invite admin</dt>
                      <dd className="font-medium text-navy">
                        {form.sendInvite ? "Yes" : "No"}
                      </dd>
                    </div>
                  </dl>
                </div>
              </section>
            ) : null}
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-white px-5 py-4 shadow-[0_8px_24px_rgba(5,28,61,0.04)] sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={goBack}
                  className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
                >
                  Back
                </button>
              ) : null}
              <Link
                href="/companies"
                className="rounded-xl px-4 py-2.5 text-sm font-semibold text-muted hover:text-navy"
              >
                Cancel
              </Link>
            </div>

            <div className="flex flex-wrap gap-2 sm:justify-end">
              <button
                type="button"
                disabled={savingDraft}
                onClick={() => void saveDraft()}
                className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-70"
              >
                {savingDraft ? "Saving…" : "Save as Draft"}
              </button>
              {step < 5 ? (
                <button
                  key="wizard-continue"
                  type="button"
                  onClick={goNext}
                  className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
                >
                  Continue
                </button>
              ) : (
                <button
                  key="wizard-submit"
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-70"
                >
                  {submitting
                    ? draftId
                      ? "Publishing…"
                      : "Creating…"
                    : draftId
                      ? "Publish Company"
                      : "Create Company"}
                </button>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
