import { apiRequest } from "../../services/apiClient";
import type { PaginationMeta, ReelRecord } from "../../types/reel.types";

export type InteractionType = "OPENED" | "COMPLETED" | "SKIPPED" | "DISMISSED";
export type RediscoveryFeedMode = "strict" | "infinite";

export interface RediscoveryFeedItem {
  reel: ReelRecord;
  score: number;
  reason: string;
}

export interface RediscoveryFeedResponse {
  enabled: boolean;
  reels: RediscoveryFeedItem[];
  pagination?: PaginationMeta;
}

export interface FetchRediscoveryParams {
  limit?: number;
  page?: number;
  mode?: RediscoveryFeedMode;
}

export async function fetchRediscoveryFeed(
  params: FetchRediscoveryParams = {},
): Promise<RediscoveryFeedResponse> {
  const query = new URLSearchParams();
  if (params.limit !== undefined) query.set("limit", String(params.limit));
  if (params.page !== undefined) query.set("page", String(params.page));
  if (params.mode) query.set("mode", params.mode);

  const qs = query.toString();
  return apiRequest<RediscoveryFeedResponse>(
    qs ? `/rediscovery/feed?${qs}` : "/rediscovery/feed",
  );
}

export async function recordRediscoveryInteraction(
  reelId: string,
  type: InteractionType,
): Promise<void> {
  await apiRequest(`/rediscovery/${reelId}/interact`, {
    method: "POST",
    body: { type },
  });
}
