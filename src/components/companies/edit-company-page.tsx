"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import {
  FieldInput,
  FieldSelect,
  FieldTextarea,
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
  verificationStatusOptions,
  type AddCompanyFormState,
} from "@/lib/add-company-options";
import {
  getOrganisation,
  listBusinessCategories,
  listSubscriptionPlans,
  updateOrganisation,
  type ApiBusinessCategory,
} from "@/lib/api";
import {
  mapOrganisationToAddCompanyForm,
  mapOrganisationToUpdatePayload,
} from "@/lib/map-organisation";
import { toast } from "@/lib/toast";

type EditCompanyPageProps = {
  companyId: string;
};

export function EditCompanyPage({ companyId }: EditCompanyPageProps) {
  const router = useRouter();
  const [form, setForm] = useState<AddCompanyFormState>(initialAddCompanyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState<ApiBusinessCategory[]>([]);
  const [industryChoices, setIndustryChoices] = useState<string[]>([
    ...industryOptions,
  ]);
  const [planChoices, setPlanChoices] = useState<string[]>([
    ...subscriptionPlanOptions,
  ]);
  const isNigeria = form.country === "Nigeria";
  const cityOptions = isNigeria ? citiesForNigeriaState(form.state) : [];

  useEffect(() => {
    void listBusinessCategories({ status: "active" })
      .then((rows) => {
        setCategories(rows);
        const names = rows.map((category) => category.name);
        if (names.length > 0) setIndustryChoices(names);
      })
      .catch(() => undefined);
    void listSubscriptionPlans({ status: "active" })
      .then((plans) => {
        const names = plans.map((plan) => plan.name).filter(Boolean);
        if (names.length > 0) setPlanChoices(names);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void getOrganisation(companyId)
      .then((organisation) => {
        if (cancelled) return;
        if (organisation.status === "draft") {
          router.replace(`/companies/new?draftId=${organisation.id}`);
          return;
        }
        setForm(mapOrganisationToAddCompanyForm(organisation));
      })
      .catch((error) => {
        if (cancelled) return;
        toast.error(
          "Load failed",
          error instanceof Error ? error.message : "Unable to load company.",
        );
        router.replace("/companies");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [companyId, router]);

  function update<K extends keyof AddCompanyFormState>(
    key: K,
    value: AddCompanyFormState[K],
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!form.companyName.trim()) {
      toast.error("Missing name", "Company name is required.");
      return;
    }

    setSaving(true);
    try {
      const updated = await updateOrganisation(
        companyId,
        mapOrganisationToUpdatePayload(form),
      );
      toast.success("Company updated", `${updated.name} has been saved.`);
      router.push(`/companies/${updated.id}`);
    } catch (error) {
      toast.error(
        "Update failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="px-6 pt-8 pb-8 lg:px-8">
        <div className="rounded-2xl border border-border bg-white p-8 text-center text-sm text-muted shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          Loading company…
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
      <div className="max-w-3xl">
        <Link
          href={`/companies/${companyId}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition hover:text-primary"
        >
          <span aria-hidden>←</span>
          Back to company
        </Link>
        <h1 className="mt-4 font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
          Edit Company
        </h1>
        <p className="mt-1.5 text-sm text-muted sm:text-base">
          Update company profile, subscription, and account settings.
        </p>
      </div>

      <form
        onSubmit={(event) => void onSubmit(event)}
        className="max-w-4xl space-y-5 rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)] sm:p-6"
      >
        <SectionIntro
          title="Company information"
          description="Business identity and contact details."
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <FieldInput
            id="companyName"
            label="Company name"
            required
            value={form.companyName}
            onChange={(v) => update("companyName", v)}
          />
          <FieldInput
            id="tradingName"
            label="Trading name"
            value={form.tradingName}
            onChange={(v) => update("tradingName", v)}
          />
          <FieldInput
            id="registrationNumber"
            label="Registration number"
            value={form.registrationNumber}
            onChange={(v) => update("registrationNumber", v)}
          />
          <FieldSelect
            id="businessType"
            label="Business type"
            value={form.businessType}
            onChange={(v) => update("businessType", v)}
            options={businessTypeOptions}
          />
          <FieldSelect
            id="industry"
            label="Industry"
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
          />
          <FieldInput
            id="companyEmail"
            label="Company email"
            type="email"
            value={form.companyEmail}
            onChange={(v) => update("companyEmail", v)}
          />
          <FieldInput
            id="companyPhone"
            label="Phone"
            value={form.companyPhone}
            onChange={(v) => update("companyPhone", v)}
          />
          <FieldInput
            id="website"
            label="Website"
            value={form.website}
            onChange={(v) => update("website", v)}
          />
          <FieldSelect
            id="country"
            label="Country"
            value={form.country}
            onChange={(v) => {
              setForm((prev) => ({
                ...prev,
                country: v,
                state: "",
                city: "",
              }));
            }}
            options={countryOptions}
          />
          {isNigeria ? (
            <FieldSelect
              id="state"
              label="State"
              value={form.state}
              onChange={(v) =>
                setForm((prev) => ({ ...prev, state: v, city: "" }))
              }
              options={nigeriaStateOptions}
            />
          ) : (
            <FieldInput
              id="state"
              label="State / Region"
              value={form.state}
              onChange={(v) => update("state", v)}
            />
          )}
          {isNigeria && cityOptions.length > 0 ? (
            <FieldSelect
              id="city"
              label="City"
              value={form.city}
              onChange={(v) => update("city", v)}
              options={cityOptions}
            />
          ) : (
            <FieldInput
              id="city"
              label="City"
              value={form.city}
              onChange={(v) => update("city", v)}
            />
          )}
          <div className="sm:col-span-2">
            <FieldTextarea
              id="businessAddress"
              label="Business address"
              value={form.businessAddress}
              onChange={(v) => update("businessAddress", v)}
            />
          </div>
        </div>

        <SectionIntro
          title="Subscription"
          description="Plan and billing preferences."
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <FieldSelect
            id="subscriptionPlan"
            label="Plan"
            value={form.subscriptionPlan}
            onChange={(v) => update("subscriptionPlan", v)}
            options={planChoices}
          />
          <FieldSelect
            id="billingCycle"
            label="Billing cycle"
            value={form.billingCycle}
            onChange={(v) => update("billingCycle", v)}
            options={billingCycleOptions}
          />
          <FieldInput
            id="subscriptionStartDate"
            label="Start date"
            type="date"
            value={form.subscriptionStartDate}
            onChange={(v) => update("subscriptionStartDate", v)}
          />
          <FieldSelect
            id="trialPeriod"
            label="Trial period"
            value={form.trialPeriod}
            onChange={(v) => update("trialPeriod", v)}
            options={trialPeriodOptions}
          />
          <FieldInput
            id="employeeAllowance"
            label="Employee allowance"
            value={form.employeeAllowance}
            onChange={(v) => update("employeeAllowance", v)}
          />
          <FieldSelect
            id="initialSubscriptionStatus"
            label="Subscription status"
            value={form.initialSubscriptionStatus}
            onChange={(v) => update("initialSubscriptionStatus", v)}
            options={initialSubscriptionStatusOptions}
          />
        </div>

        <SectionIntro
          title="Account settings"
          description="Verification and access controls."
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <FieldSelect
            id="verificationStatus"
            label="Verification status"
            value={form.verificationStatus}
            onChange={(v) => update("verificationStatus", v)}
            options={verificationStatusOptions}
          />
          <FieldSelect
            id="accountStatus"
            label="Account status"
            value={form.accountStatus}
            onChange={(v) => update("accountStatus", v)}
            options={accountStatusOptions}
          />
          <FieldSelect
            id="allowCompanyAccess"
            label="Workspace access"
            value={form.allowCompanyAccess}
            onChange={(v) => update("allowCompanyAccess", v)}
            options={allowAccessOptions}
          />
          <FieldInput
            id="workspaceName"
            label="Workspace name"
            value={form.workspaceName}
            onChange={(v) => update("workspaceName", v)}
          />
          <FieldInput
            id="primaryColour"
            label="Primary colour"
            value={form.primaryColour}
            onChange={(v) => update("primaryColour", v)}
          />
          <FieldInput
            id="secondaryColour"
            label="Secondary colour"
            value={form.secondaryColour}
            onChange={(v) => update("secondaryColour", v)}
          />
        </div>

        <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-5">
          <Link
            href={`/companies/${companyId}`}
            className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-70"
          >
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
