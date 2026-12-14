export const dashboardKpis = {
  activeOrgs: { value: 48, delta: "+6.2%", active: 41, pending: 5, suspended: 2 },
  pendingInvites: { value: 12, delta: "+2", sent: 28, accepted: 16, expired: 4 },
  suspendedOrgs: { value: 2, delta: "0" },
  health: { label: "Healthy", servicesUp: 5, servicesTotal: 5 },
};

export const orgsOverTime = [
  { month: "Jul", orgs: 18 },
  { month: "Aug", orgs: 22 },
  { month: "Sep", orgs: 27 },
  { month: "Oct", orgs: 31 },
  { month: "Nov", orgs: 36 },
  { month: "Dec", orgs: 41 },
  { month: "Jan", orgs: 44 },
  { month: "Feb", orgs: 48 },
];

export const inviteFunnel = [
  { name: "Sent", value: 28, color: "#08BB1E" },
  { name: "Accepted", value: 16, color: "#079E1A" },
  { name: "Expired", value: 4, color: "#FF9500" },
];

export const orgStatusMix = [
  { name: "Active", value: 41, color: "#08BB1E" },
  { name: "Pending", value: 5, color: "#A8E6B0" },
  { name: "Suspended", value: 2, color: "#FF9500" },
];

export const recentOrganisations = [
  {
    id: "org_acme",
    name: "Acme Outsourcing",
    slug: "acme-outsourcing",
    owner: "owner@acme.com",
    users: 126,
    status: "Active" as const,
    createdAt: "12 Feb 2026",
  },
  {
    id: "org_north",
    name: "Northwind Staffing",
    slug: "northwind-staffing",
    owner: "ops@northwind.io",
    users: 84,
    status: "Active" as const,
    createdAt: "08 Feb 2026",
  },
  {
    id: "org_bright",
    name: "BrightPath Contracts",
    slug: "brightpath",
    owner: "admin@brightpath.co",
    users: 0,
    status: "Pending" as const,
    createdAt: "11 Feb 2026",
  },
  {
    id: "org_harbor",
    name: "Harbor Workforce",
    slug: "harbor-workforce",
    owner: "finance@harbor.ng",
    users: 53,
    status: "Suspended" as const,
    createdAt: "02 Jan 2026",
  },
];

export const attentionItems = [
  {
    id: "att_1",
    title: "BrightPath owner invite expires in 18h",
    meta: "Invite • Pending acceptance",
    tone: "warning" as const,
  },
  {
    id: "att_2",
    title: "Harbor Workforce suspended — billing hold",
    meta: "Organisation • Needs review",
    tone: "danger" as const,
  },
  {
    id: "att_3",
    title: "Resend invite for Apex Facilities owner",
    meta: "Invite • Expired yesterday",
    tone: "warning" as const,
  },
];

export const recentActivity = [
  {
    id: "act_1",
    title: "Organisation created",
    detail: "Acme Outsourcing by Super Admin",
    time: "2h ago",
  },
  {
    id: "act_2",
    title: "Invite accepted",
    detail: "ops@northwind.io joined as Org Owner",
    time: "5h ago",
  },
  {
    id: "act_3",
    title: "Organisation suspended",
    detail: "Harbor Workforce",
    time: "1d ago",
  },
  {
    id: "act_4",
    title: "Platform health check passed",
    detail: "API, DB, Redis, Email, Storage",
    time: "1d ago",
  },
];
