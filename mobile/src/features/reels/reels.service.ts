import { apiRequest } from "../../services/apiClient";
import type {
  CategoryRecord,
  PaginatedReelsResponse,
  ReelRecord,
  ReelStatus,
  SaveReelPayload,
} from "../../types/reel.types";

export interface ListReelsParams {
  page?: number;
  limit?: number;
  status?: ReelStatus;
  categoryId?: string;
  collectionId?: string;
  q?: string;
}

export async function fetchReels(
  params: ListReelsParams = {},
): Promise<PaginatedReelsResponse> {
  const query = new URLSearchParams();
  if (params.page !== undefined) query.set("page", String(params.page));
  if (params.limit !== undefined) query.set("limit", String(params.limit));
  if (params.status) query.set("status", params.status);
  if (params.categoryId) query.set("categoryId", params.categoryId);
  if (params.collectionId) query.set("collectionId", params.collectionId);
  const trimmedQ = params.q?.trim();
  if (trimmedQ) query.set("q", trimmedQ);

  const qs = query.toString();
  const path = qs ? `/reels?${qs}` : "/reels";
  return apiRequest<PaginatedReelsResponse>(path);
}

export async function saveReel(
  payload: SaveReelPayload,
): Promise<{ reel: ReelRecord }> {
  return apiRequest<{ reel: ReelRecord }>("/reels", {
    method: "POST",
    body: payload,
  });
}

export async function fetchCategories(): Promise<CategoryRecord[]> {
  const response = await apiRequest<{ categories: CategoryRecord[] }>(
    "/categories",
  );
  return response.categories;
}

export async function createCategory(name: string): Promise<CategoryRecord> {
  const response = await apiRequest<{ category: CategoryRecord }>(
    "/categories",
    {
      method: "POST",
      body: { name },
    },
  );
  return response.category;
}

export async function fetchReelById(reelId: string): Promise<ReelRecord> {
  const response = await apiRequest<{ reel: ReelRecord }>(`/reels/${reelId}`);
  return response.reel;
}

export async function updateReel(
  reelId: string,
  payload: { caption?: string | null; status?: ReelStatus },
): Promise<ReelRecord> {
  const response = await apiRequest<{ reel: ReelRecord }>(`/reels/${reelId}`, {
    method: "PATCH",
    body: payload,
  });
  return response.reel;
}

export async function deleteReel(reelId: string): Promise<void> {
  await apiRequest<void>(`/reels/${reelId}`, {
    method: "DELETE",
  });
}

export async function assignCategoryToReel(
  reelId: string,
  categoryId: string,
): Promise<void> {
  await apiRequest<{ message: string }>(
    `/reels/${reelId}/categories/${categoryId}`,
    { method: "POST" },
  );
}

export async function removeCategoryFromReel(
  reelId: string,
  categoryId: string,
): Promise<void> {
  await apiRequest<void>(`/reels/${reelId}/categories/${categoryId}`, {
    method: "DELETE",
  });
}
