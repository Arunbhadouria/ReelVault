import { apiRequest } from "../../services/apiClient";
import type { CollectionRecord } from "../../types/reel.types";

export async function fetchCollections(): Promise<CollectionRecord[]> {
  const response = await apiRequest<{ collections: CollectionRecord[] }>(
    "/collections",
  );
  return response.collections;
}

export async function createCollection(payload: {
  name: string;
  description?: string;
}): Promise<CollectionRecord> {
  const response = await apiRequest<{ collection: CollectionRecord }>(
    "/collections",
    {
      method: "POST",
      body: payload,
    },
  );
  return response.collection;
}

export async function assignCollectionToReel(
  reelId: string,
  collectionId: string,
): Promise<void> {
  await apiRequest<{ message: string }>(
    `/reels/${reelId}/collections/${collectionId}`,
    { method: "POST" },
  );
}

export async function removeCollectionFromReel(
  reelId: string,
  collectionId: string,
): Promise<void> {
  await apiRequest<void>(
    `/reels/${reelId}/collections/${collectionId}`,
    { method: "DELETE" },
  );
}

export async function deleteCollection(collectionId: string): Promise<void> {
  await apiRequest<void>(`/collections/${collectionId}`, {
    method: "DELETE",
  });
}
