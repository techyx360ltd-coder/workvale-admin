export type AccountStatus = "Active" | "Inactive" | "Suspended" | "Draft";
export type VerificationStatus =
  | "Verified"
  | "Pending review"
  | "Rejected"
  | "Unverified";
export type SubscriptionPlan =
  | "Free Trial"
  | "Starter"
  | "Growth"
  | "Professional"
  | "Enterprise";
export type SubscriptionStatus = "Active" | "Past due" | "Cancelled" | "Trial";

export type CompanyRecord = {
  id: string;
  name: string;
  email: string;
  registrationNo: string;
  employeesManaged: number;
  subscriptionPlan: SubscriptionPlan;
  subscriptionStatus: SubscriptionStatus;
  verification: VerificationStatus;
  accountStatus: AccountStatus;
  dateJoined: string;
  dateJoinedIso: string;
  industry: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  initials: string;
  accent: string;
};

export const companyStats = {
  total: { value: 248, delta: "↑ 12% this month" },
  active: { value: 216, hint: "Currently operational" },
  pendingVerification: { value: 18, hint: "Awaiting review" },
  suspended: { value: 14, hint: "Access restricted" },
};

export const demoCompanies: CompanyRecord[] = [
  {
    id: "c1",
    name: "Global Talent Solutions",
    email: "info@globaltalent.com",
    registrationNo: "RC-839201",
    employeesManaged: 1250,
    subscriptionPlan: "Professional",
    subscriptionStatus: "Active",
    verification: "Verified",
    accountStatus: "Active",
    dateJoined: "12 Nov 2026",
    dateJoinedIso: "2026-11-12",
    industry: "Recruitment",
    phone: "+234 801 234 5678",
    address: "14 Admiralty Way, Lekki Phase 1",
    city: "Lagos",
    country: "Nigeria",
    initials: "GT",
    accent: "#08bb1e",
  },
  {
    id: "c2",
    name: "Acme Outsourcing Ltd",
    email: "admin@acmeoutsourcing.com",
    registrationNo: "RC-552018",
    employeesManaged: 875,
    subscriptionPlan: "Growth",
    subscriptionStatus: "Active",
    verification: "Pending review",
    accountStatus: "Active",
    dateJoined: "08 Dec 2026",
    dateJoinedIso: "2026-12-08",
    industry: "Outsourcing",
    phone: "+234 802 445 1190",
    address: "Plot 22, Central Business District",
    city: "Abuja",
    country: "Nigeria",
    initials: "AO",
    accent: "#08bb1e",
  },
  {
    id: "c3",
    name: "Bright Workforce Ltd",
    email: "hello@brightworkforce.com",
    registrationNo: "RC-771044",
    employeesManaged: 320,
    subscriptionPlan: "Starter",
    subscriptionStatus: "Past due",
    verification: "Verified",
    accountStatus: "Suspended",
    dateJoined: "02 Dec 2026",
    dateJoinedIso: "2026-12-02",
    industry: "Staffing",
    phone: "+234 803 990 2211",
    address: "8 Trans Amadi Industrial Layout",
    city: "Port Harcourt",
    country: "Nigeria",
    initials: "BW",
    accent: "#ff9500",
  },
  {
    id: "c4",
    name: "Nexus Facility Partners",
    email: "ops@nexusfacility.com",
    registrationNo: "RC-440912",
    employeesManaged: 640,
    subscriptionPlan: "Growth",
    subscriptionStatus: "Active",
    verification: "Verified",
    accountStatus: "Active",
    dateJoined: "19 Oct 2026",
    dateJoinedIso: "2026-10-19",
    industry: "Facility Management",
    phone: "+234 805 112 3344",
    address: "3 Adeola Odeku Street, Victoria Island",
    city: "Lagos",
    country: "Nigeria",
    initials: "NF",
    accent: "#051c3d",
  },
  {
    id: "c5",
    name: "PrimeGuard Security Co",
    email: "contact@primeguard.ng",
    registrationNo: "RC-318877",
    employeesManaged: 2100,
    subscriptionPlan: "Enterprise",
    subscriptionStatus: "Active",
    verification: "Verified",
    accountStatus: "Active",
    dateJoined: "03 Sep 2026",
    dateJoinedIso: "2026-09-03",
    industry: "Security",
    phone: "+234 809 667 8890",
    address: "Industrial Estate, Ikeja",
    city: "Lagos",
    country: "Nigeria",
    initials: "PG",
    accent: "#ff3b30",
  },
  {
    id: "c6",
    name: "Horizon Temp Staffing",
    email: "team@horizontemp.com",
    registrationNo: "RC-990145",
    employeesManaged: 145,
    subscriptionPlan: "Starter",
    subscriptionStatus: "Trial",
    verification: "Unverified",
    accountStatus: "Inactive",
    dateJoined: "11 Dec 2026",
    dateJoinedIso: "2026-12-11",
    industry: "Temporary Staffing",
    phone: "+234 701 223 4455",
    address: "Suite 4, Ring Road Business Hub",
    city: "Ibadan",
    country: "Nigeria",
    initials: "HT",
    accent: "#8c8ea4",
  },
  {
    id: "c7",
    name: "Vertex People Group",
    email: "hello@vertexpeople.com",
    registrationNo: "RC-661203",
    employeesManaged: 980,
    subscriptionPlan: "Professional",
    subscriptionStatus: "Active",
    verification: "Pending review",
    accountStatus: "Active",
    dateJoined: "28 Nov 2026",
    dateJoinedIso: "2026-11-28",
    industry: "HR Outsourcing",
    phone: "+234 806 554 7788",
    address: "12 Ahmadu Bello Way",
    city: "Kaduna",
    country: "Nigeria",
    initials: "VP",
    accent: "#079e1a",
  },
  {
    id: "c8",
    name: "Atlas Contract Services",
    email: "admin@atlascontract.com",
    registrationNo: "RC-228901",
    employeesManaged: 410,
    subscriptionPlan: "Growth",
    subscriptionStatus: "Cancelled",
    verification: "Rejected",
    accountStatus: "Suspended",
    dateJoined: "15 Aug 2026",
    dateJoinedIso: "2026-08-15",
    industry: "Contract Staffing",
    phone: "+234 813 778 9901",
    address: "Warehouse Road, Apapa",
    city: "Lagos",
    country: "Nigeria",
    initials: "AC",
    accent: "#ff3b30",
  },
  {
    id: "c9",
    name: "Summit Staffing Hub",
    email: "hello@summitstaffing.com",
    registrationNo: "RC-104482",
    employeesManaged: 560,
    subscriptionPlan: "Growth",
    subscriptionStatus: "Active",
    verification: "Verified",
    accountStatus: "Active",
    dateJoined: "21 Oct 2026",
    dateJoinedIso: "2026-10-21",
    industry: "Staffing",
    phone: "+234 807 221 3344",
    address: "5 Independence Layout",
    city: "Enugu",
    country: "Nigeria",
    initials: "SS",
    accent: "#08bb1e",
  },
  {
    id: "c10",
    name: "Cascade Workforce Ltd",
    email: "ops@cascadeworkforce.com",
    registrationNo: "RC-775501",
    employeesManaged: 230,
    subscriptionPlan: "Starter",
    subscriptionStatus: "Trial",
    verification: "Pending review",
    accountStatus: "Active",
    dateJoined: "05 Dec 2026",
    dateJoinedIso: "2026-12-05",
    industry: "Outsourcing",
    phone: "+234 812 667 1100",
    address: "18 Marina Road",
    city: "Lagos",
    country: "Nigeria",
    initials: "CW",
    accent: "#051c3d",
  },
  {
    id: "c11",
    name: "Pioneer Temp Force",
    email: "team@pioneertemp.com",
    registrationNo: "RC-339018",
    employeesManaged: 175,
    subscriptionPlan: "Starter",
    subscriptionStatus: "Active",
    verification: "Unverified",
    accountStatus: "Inactive",
    dateJoined: "30 Sep 2026",
    dateJoinedIso: "2026-09-30",
    industry: "Temporary Staffing",
    phone: "+234 701 889 2200",
    address: "Shop 12, Sabo Market Complex",
    city: "Ilorin",
    country: "Nigeria",
    initials: "PT",
    accent: "#8c8ea4",
  },
  {
    id: "c12",
    name: "Falcon Security Partners",
    email: "info@falconsecurity.ng",
    registrationNo: "RC-881244",
    employeesManaged: 1480,
    subscriptionPlan: "Enterprise",
    subscriptionStatus: "Active",
    verification: "Verified",
    accountStatus: "Active",
    dateJoined: "14 Jul 2026",
    dateJoinedIso: "2026-07-14",
    industry: "Security",
    phone: "+234 809 445 7788",
    address: "Km 12, Lagos-Ibadan Expressway",
    city: "Ogun",
    country: "Nigeria",
    initials: "FS",
    accent: "#ff9500",
  },
];

export type CompanyQuickTab =
  | "all"
  | "active"
  | "pending"
  | "suspended"
  | "inactive";

export const companyQuickTabs: { id: CompanyQuickTab; label: string }[] = [
  { id: "all", label: "All Companies" },
  { id: "active", label: "Active" },
  { id: "pending", label: "Pending review" },
  { id: "suspended", label: "Suspended" },
  { id: "inactive", label: "Inactive" },
];
