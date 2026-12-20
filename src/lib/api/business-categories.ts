import { apiFetch } from "./client";

export type ApiBusinessCategoryStatus = "active" | "inactive";

export type ApiBusinessCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  status: ApiBusinessCategoryStatus;
  companiesCount: number;
  createdAt: string;
  updatedAt: string;
};

export async function listBusinessCategories(params?: {
  status?: ApiBusinessCategoryStatus;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiFetch<ApiBusinessCategory[]>(
    `/business-categories${suffix}`,
    { method: "GET" },
    "Unable to load business categories.",
  );
}

export async function createBusinessCategory(payload: {
  name: string;
  slug?: string;
  description?: string;
  status?: ApiBusinessCategoryStatus;
}) {
  return apiFetch<ApiBusinessCategory>(
    "/business-categories",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to create category.",
  );
}

export async function updateBusinessCategory(
  id: string,
  payload: {
    name?: string;
    slug?: string;
    description?: string | null;
    status?: ApiBusinessCategoryStatus;
  },
) {
  return apiFetch<ApiBusinessCategory>(
    `/business-categories/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
    "Unable to update category.",
  );
}

export async function deleteBusinessCategory(id: string) {
  return apiFetch<{ id: string; deleted: true }>(
    `/business-categories/${id}`,
    { method: "DELETE" },
    "Unable to delete category.",
  );
}
