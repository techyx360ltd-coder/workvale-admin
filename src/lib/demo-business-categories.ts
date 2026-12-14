export type CategoryStatus = "Active" | "Inactive";

export type BusinessCategory = {
  id: string;
  name: string;
  slug: string;
  description: string;
  companiesCount: number;
  status: CategoryStatus;
  createdAt: string;
  createdAtIso: string;
  updatedAt: string;
};

export type CategoryQuickTab = "all" | "active" | "inactive";

export const categoryQuickTabs: { id: CategoryQuickTab; label: string }[] = [
  { id: "all", label: "All Categories" },
  { id: "active", label: "Active" },
  { id: "inactive", label: "Inactive" },
];
