export type AdminNavItem = {
  label: string;
  href: string;
  /** Any one of these platform permissions opens the page. Omit for everyone. */
  permissions?: string[];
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
      { label: "Companies", href: "/companies", permissions: ["organisations.read"] },
      { label: "Employees", href: "/employees", permissions: ["employees.read"] },
      {
        label: "Business Categories",
        href: "/business-categories",
        permissions: ["business_categories.read"],
      },
      {
        label: "Company Verification",
        href: "/company-verification",
        permissions: ["organisations.update"],
      },
    ],
  },
  {
    id: "subscription-revenue",
    label: "Subscription & Revenue",
    items: [
      {
        label: "Subscription Plans",
        href: "/subscription-plans",
        permissions: ["subscription_plans.read"],
      },
      {
        label: "Company Subscriptions",
        href: "/company-subscriptions",
        permissions: ["organisations.read"],
      },
      {
        label: "Platform Invoices",
        href: "/platform-invoices",
        permissions: ["platform_invoices.read"],
      },
      {
        label: "Payments & Transactions",
        href: "/payments-transactions",
        permissions: ["platform_payments.read"],
      },
      {
        label: "Revenue Analytics",
        href: "/revenue-analytics",
        permissions: ["platform_analytics.read"],
      },
    ],
  },
  {
    id: "platform-operations",
    label: "Platform Operations",
    items: [
      { label: "Platform Activity", href: "/platform-activity", permissions: ["audit.read"] },
      {
        label: "Usage & Consumption",
        href: "/usage-consumption",
        permissions: ["platform_analytics.read"],
      },
      { label: "Announcements", href: "/announcements", permissions: ["announcements.read"] },
      {
        label: "Support & Complaints",
        href: "/support-complaints",
        permissions: ["support_tickets.read"],
      },
    ],
  },
  {
    id: "integrations-services",
    label: "Integrations & Services",
    items: [
      { label: "Integrations", href: "/integrations", permissions: ["platform_integrations.read"] },
      {
        label: "Company Connectors",
        href: "/company-connectors",
        permissions: ["platform_integrations.read"],
      },
      {
        label: "API Management",
        href: "/api-management",
        permissions: ["platform_integrations.read"],
      },
      {
        label: "Webhooks",
        href: "/webhooks",
        permissions: ["platform_integrations.read"],
      },
      {
        label: "AI Services",
        href: "/ai-services",
        permissions: ["platform_integrations.read"],
      },
    ],
  },
  {
    id: "reports-analytics",
    label: "Reports & Analytics",
    items: [
      { label: "Business Reports", href: "/business-reports", permissions: ["organisations.read"] },
      {
        label: "Financial Reports",
        href: "/financial-reports",
        permissions: ["platform_analytics.read"],
      },
      {
        label: "Platform Reports",
        href: "/platform-reports",
        permissions: ["platform_analytics.read"],
      },
    ],
  },
  {
    id: "administration",
    label: "Administration",
    items: [
      {
        label: "Admin Staff & Roles",
        href: "/admin-staff-roles",
        permissions: ["users.read", "roles.read"],
      },
      {
        label: "Platform Settings",
        href: "/platform-settings",
        permissions: ["settings.update"],
      },
      {
        label: "Security & Access Control",
        href: "/security-access",
        permissions: ["settings.update"],
      },
      { label: "Audit Logs", href: "/audit-logs", permissions: ["audit.read"] },
    ],
  },
];

export const adminFooterLinks: AdminNavItem[] = [];

type PermissionCheck = (...permissions: string[]) => boolean;

function itemAllowed(item: AdminNavItem, can: PermissionCheck): boolean {
  return !item.permissions?.length || can(...item.permissions);
}

/** Sections the user can see, with items they cannot open removed. */
export function visibleAdminNavSections(can: PermissionCheck): AdminNavSection[] {
  return adminNavSections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => itemAllowed(item, can)),
    }))
    .filter((section) => section.items.length > 0 || Boolean(section.href));
}

function navItemForPath(pathname: string): AdminNavItem | undefined {
  let match: AdminNavItem | undefined;
  for (const section of adminNavSections) {
    for (const item of section.items) {
      const matches = pathname === item.href || pathname.startsWith(`${item.href}/`);
      if (matches && (!match || item.href.length > match.href.length)) {
        match = item;
      }
    }
  }
  return match;
}

/** Pages not listed in the nav (dashboard, profile, help) stay open. */
export function canAccessAdminPath(pathname: string, can: PermissionCheck): boolean {
  const item = navItemForPath(pathname);
  return !item || itemAllowed(item, can);
}

export function findSectionIdForPath(pathname: string): string {
  for (const section of adminNavSections) {
    if (section.items.some((item) => item.href === pathname)) {
      return section.id;
    }
  }
  return "";
}
