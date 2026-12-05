export type ReelStatus = "TO_WATCH" | "WATCHED" | "COMPLETED" | "ARCHIVED";

export type AvailabilityStatus =
  | "UNKNOWN"
  | "AVAILABLE"
  | "UNAVAILABLE"
  | "RESTRICTED";

export interface ReelTagSummary {
  id: string;
  name: string;
}

export interface ReelRecord {
  id: string;
  userId: string;
  url: string;
  normalizedUrl: string;
  caption: string | null;
  thumbnailUrl: string | null;
  status: ReelStatus;
  availabilityStatus: AvailabilityStatus;
  savedAt: string;
  createdAt: string;
  updatedAt: string;
  categories?: ReelTagSummary[];
  collections?: ReelTagSummary[];
}

export interface CollectionRecord {
  id: string;
  userId: string;
  name: string;
  description: string | null;
  createdAt: string;
  reelsCount?: number;
}

export interface NoteRecord {
  id: string;
  reelId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface PaginatedReelsResponse {
  items: ReelRecord[];
  pagination: PaginationMeta;
}

export interface CategoryRecord {
  id: string;
  userId: string;
  name: string;
  isDefault: boolean;
  createdAt: string;
  reelsCount?: number;
}

export interface SaveReelPayload {
  url: string;
  caption?: string;
}

/**
 * Extracts the Instagram shortcode from a normalized Reel URL for display fallback.
 */
export function extractReelShortcode(url: string): string {
  const match = url.match(/\/(?:reel|reels|p)\/([A-Za-z0-9_-]+)/);
  return match?.[1] ?? "Reel";
}

/**
 * Builds Instagram's official embed URL for in-app WebView playback.
 */
export function buildInstagramEmbedUrl(normalizedUrl: string): string {
  const shortcode = extractReelShortcode(normalizedUrl);
  return `https://www.instagram.com/reel/${shortcode}/embed/`;
}
