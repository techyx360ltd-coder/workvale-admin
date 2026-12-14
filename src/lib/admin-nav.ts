export type AdminNavItem = {
  label: string;
  href: string;
};

export type AdminNavSection = {
  id: string;
  label: string;
  /** If set with empty items, the section itself navigates here */
  href?: string;
  items: AdminNavItem[];
};

export const adminNavSections: AdminNavSection[] = [
  {
    id: "overview",
    label: "Overview",
    href: "/dashboard",
    items: [],
  },
  {
    id: "business-management",
    label: "Business Management",
    items: [
      { label: "Companies", href: "/companies" },
      { label: "Employees", href: "/employees" },
      { label: "Business Categories", href: "/business-categories" },
      { label: "Company Verification", href: "/company-verification" },
    ],
  },
  {
    id: "subscription-revenue",
    label: "Subscription & Revenue",
    items: [
      { label: "Subscription Plans", href: "/subscription-plans" },
      { label: "Company Subscriptions", href: "/company-subscriptions" },
      { label: "Platform Invoices", href: "/platform-invoices" },
      { label: "Payments & Transactions", href: "/payments-transactions" },
      { label: "Revenue Analytics", href: "/revenue-analytics" },
    ],
  },
  {
    id: "platform-operations",
    label: "Platform Operations",
    items: [
      { label: "Platform Activity", href: "/platform-activity" },
      { label: "Usage & Consumption", href: "/usage-consumption" },
      { label: "Announcements", href: "/announcements" },
      { label: "Support & Complaints", href: "/support-complaints" },
    ],
  },
  {
    id: "integrations-services",
    label: "Integrations & Services",
    items: [
      { label: "Integrations", href: "/integrations" },
      { label: "Company Connectors", href: "/company-connectors" },
      { label: "API Management", href: "/api-management" },
      { label: "Webhooks", href: "/webhooks" },
      { label: "AI Services & Usage", href: "/ai-services" },
    ],
  },
  {
    id: "reports-analytics",
    label: "Reports & Analytics",
    items: [
      { label: "Business Reports", href: "/business-reports" },
      { label: "Financial Reports", href: "/financial-reports" },
      { label: "Platform Reports", href: "/platform-reports" },
    ],
  },
  {
    id: "administration",
    label: "Administration",
    items: [
      { label: "Admin Staff & Roles", href: "/admin-staff-roles" },
      { label: "Platform Settings", href: "/platform-settings" },
      { label: "Security & Access Control", href: "/security-access" },
      { label: "Audit Logs", href: "/audit-logs" },
    ],
  },
];

export const adminFooterLinks: AdminNavItem[] = [];

export function findSectionIdForPath(pathname: string): string {
  for (const section of adminNavSections) {
    if (section.items.some((item) => item.href === pathname)) {
      return section.id;
    }
  }
  return "";
}
