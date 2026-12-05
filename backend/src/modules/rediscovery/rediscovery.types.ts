import type { z } from "zod";
import type { InteractionType } from "../../generated/prisma/enums.js";
import type { PaginationMeta, ReelRecord } from "../reels/reels.types.js";
import type {
  interactSchema,
  rediscoveryFeedQuerySchema,
} from "./rediscovery.validation.js";

export type RediscoveryFeedQuery = z.infer<typeof rediscoveryFeedQuerySchema>;
export type RediscoveryFeedMode = "strict" | "infinite";
export type RediscoveryInteractInput = z.infer<typeof interactSchema>;

export interface RediscoveryHistoryRecord {
  id: string;
  userId: string;
  reelId: string;
  shownAt: Date;
  interactionType: InteractionType | null;
}

export interface RediscoveryFeedItem {
  reel: ReelRecord;
  score: number;
  reason: string;
}

export interface RediscoveryFeedResult {
  enabled: boolean;
  reels: RediscoveryFeedItem[];
  pagination?: PaginationMeta;
}
