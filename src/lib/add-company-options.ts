export const businessTypeOptions = [
  "Limited Liability Company",
  "Public Limited Company",
  "Sole Proprietorship",
  "Partnership",
  "Other",
] as const;

export const industryOptions = [
  "Outsourcing Services",
  "Recruitment & Staffing",
  "Human Resource Consulting",
  "Facilities Management",
  "Security Services",
  "Business Process Outsourcing",
  "Training & Development",
  "Other",
] as const;

export const billingCycleOptions = [
  "Monthly",
  "Quarterly",
  "Annually",
] as const;

export const trialPeriodOptions = [
  "No trial",
  "7 days",
  "14 days",
  "30 days",
  "Custom",
] as const;

export const subscriptionPlanOptions = [
  "Free Trial",
  "Starter",
  "Growth",
  "Professional",
  "Enterprise",
] as const;

export const initialSubscriptionStatusOptions = [
  "Active",
  "Trial",
  "Pending Payment",
] as const;

export const verificationStatusOptions = [
  "Unverified",
  "Pending review",
  "Verified",
  "Rejected",
] as const;

export const accountStatusOptions = ["Active", "Inactive"] as const;

export const allowAccessOptions = ["Enabled", "Disabled"] as const;

export { countryOptions } from "@/lib/countries";

export {
  citiesForNigeriaState,
  nigeriaCitiesByState,
  nigeriaStateOptions,
} from "@/lib/nigeria-locations";

export const addCompanySteps = [
  {
    id: 1,
    title: "Company Information",
    description: "Business identity and contact details.",
  },
  {
    id: 2,
    title: "Company Administrator",
    description: "Primary account owner and invitation.",
  },
  {
    id: 3,
    title: "Subscription Plan",
    description: "Plan, billing cycle and allowance.",
  },
  {
    id: 4,
    title: "Company Branding",
    description: "Logo and workspace appearance.",
  },
  {
    id: 5,
    title: "Review & Create",
    description: "Verification settings and final confirmation.",
  },
] as const;

export type AddCompanyFormState = {
  companyName: string;
  tradingName: string;
  registrationNumber: string;
  businessType: string;
  industry: string;
  businessCategoryId: string;
  companyEmail: string;
  companyPhone: string;
  website: string;
  country: string;
  state: string;
  city: string;
  businessAddress: string;
  adminFirstName: string;
  adminLastName: string;
  adminEmail: string;
  adminPhone: string;
  adminJobTitle: string;
  sendInvite: boolean;
  subscriptionPlan: string;
  billingCycle: string;
  subscriptionStartDate: string;
  trialPeriod: string;
  employeeAllowance: string;
  initialSubscriptionStatus: string;
  logoFileName: string;
  logoUrl: string;
  primaryColour: string;
  secondaryColour: string;
  workspaceName: string;
  verificationStatus: string;
  accountStatus: string;
  allowCompanyAccess: string;
};

export const initialAddCompanyForm: AddCompanyFormState = {
  companyName: "",
  tradingName: "",
  registrationNumber: "",
  businessType: "",
  industry: "",
  businessCategoryId: "",
  companyEmail: "",
  companyPhone: "",
  website: "",
  country: "Nigeria",
  state: "",
  city: "",
  businessAddress: "",
  adminFirstName: "",
  adminLastName: "",
  adminEmail: "",
  adminPhone: "",
  adminJobTitle: "",
  sendInvite: true,
  subscriptionPlan: "",
  billingCycle: "",
  subscriptionStartDate: "",
  trialPeriod: "No trial",
  employeeAllowance: "",
  initialSubscriptionStatus: "Active",
  logoFileName: "",
  logoUrl: "",
  primaryColour: "#08BB1E",
  secondaryColour: "#051C3D",
  workspaceName: "",
  verificationStatus: "Unverified",
  accountStatus: "Active",
  allowCompanyAccess: "Enabled",
};
