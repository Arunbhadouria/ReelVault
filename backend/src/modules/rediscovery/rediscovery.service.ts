import type { InteractionType } from "../../generated/prisma/enums.js";
import { getOrCreateUserPreferences } from "../preferences/preferences.repository.js";
import { findReelByIdAndUserId } from "../reels/reels.repository.js";
import type { ReelRecord } from "../reels/reels.types.js";
import {
  createRediscoveryInteraction,
  findEligibleReelsForRediscovery,
  findRecentRediscoveryHistory,
} from "./rediscovery.repository.js";
import type {
  RediscoveryFeedItem,
  RediscoveryFeedMode,
  RediscoveryFeedResult,
  RediscoveryHistoryRecord,
  RediscoveryInteractInput,
} from "./rediscovery.types.js";

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const HISTORY_LOOKBACK_DAYS = 30;
const MAX_AGE_BOOST_WEEKS = 52;
const DISMISSAL_PENALTY_POINTS = 15;

const COOLDOWN_DAYS: Record<InteractionType | "IMPRESSION", number> = {
  OPENED: 30,
  COMPLETED: 30,
  DISMISSED: 7,
  SKIPPED: 3,
  IMPRESSION: 14,
};

function isInCooldown(
  latestEntry: RediscoveryHistoryRecord | undefined,
  nowMs: number,
): boolean {
  if (!latestEntry) {
    return false;
  }

  const key = latestEntry.interactionType ?? "IMPRESSION";
  const cooldownMs = COOLDOWN_DAYS[key] * MS_PER_DAY;
  return nowMs - latestEntry.shownAt.getTime() < cooldownMs;
}

function scoreCandidate(
  reel: ReelRecord,
  dismissalCount: number,
  nowMs: number,
): { score: number; reason: string } {
  const daysSinceSaved = Math.max(
    0,
    Math.floor((nowMs - reel.savedAt.getTime()) / MS_PER_DAY),
  );
  const weeksSinceSaved = Math.floor(daysSinceSaved / 7);

  const baseWeight = reel.status === "TO_WATCH" ? 50 : 20;
  const ageBoost = Math.min(weeksSinceSaved, MAX_AGE_BOOST_WEEKS);
  const penalty = dismissalCount * DISMISSAL_PENALTY_POINTS;
  const score = Math.max(0, baseWeight + ageBoost - penalty);

  const statusLabel =
    reel.status === "TO_WATCH" ? "Unwatched Reel" : "Previously watched Reel";
  const reason =
    daysSinceSaved >= 1
      ? `${statusLabel} saved ${daysSinceSaved} day${daysSinceSaved === 1 ? "" : "s"} ago`
      : `Recently saved ${reel.status === "TO_WATCH" ? "unwatched " : ""}Reel`;

  return { score, reason };
}

export interface RediscoveryFeedOptions {
  page?: number;
  mode?: RediscoveryFeedMode;
}

/**
 * Computes the user's personalized rediscovery feed using deterministic
 * status weights, age prioritization, and interaction cooldowns.
 *
 * - `strict` mode (default): excludes cooldown and COMPLETED reels (used for push alerts).
 * - `infinite` mode: returns Tier 1 (fresh priority) -> Tier 2 (cooldown) -> Tier 3 (completed),
 *   paginated across all non-archived Reels.
 *
 * Pure read: does not mutate RediscoveryHistory.
 */
export async function getRediscoveryFeed(
  userId: string,
  limit: number,
  options: RediscoveryFeedOptions = {},
): Promise<RediscoveryFeedResult> {
  const page = options.page ?? 1;
  const mode = options.mode ?? "strict";

  const preferences = await getOrCreateUserPreferences(userId);
  if (!preferences.rediscoveryEnabled && mode === "strict") {
    return {
      enabled: false,
      reels: [],
    };
  }

  const nowMs = Date.now();
  const lookbackDate = new Date(nowMs - HISTORY_LOOKBACK_DAYS * MS_PER_DAY);
  const includeCompleted = mode === "infinite";

  const [eligibleReels, recentHistory] = await Promise.all([
    findEligibleReelsForRediscovery(userId, includeCompleted),
    findRecentRediscoveryHistory(userId, lookbackDate),
  ]);

  const latestByReelId = new Map<string, RediscoveryHistoryRecord>();
  const dismissalsByReelId = new Map<string, number>();

  // recentHistory is ordered by shownAt DESC, so the first seen per reelId is the latest
  for (const entry of recentHistory) {
    if (!latestByReelId.has(entry.reelId)) {
      latestByReelId.set(entry.reelId, entry);
    }
    if (entry.interactionType === "DISMISSED") {
      dismissalsByReelId.set(
        entry.reelId,
        (dismissalsByReelId.get(entry.reelId) ?? 0) + 1,
      );
    }
  }

  const tierFresh: RediscoveryFeedItem[] = [];
  const tierCooldown: RediscoveryFeedItem[] = [];
  const tierCompleted: RediscoveryFeedItem[] = [];

  for (const reel of eligibleReels) {
    if (reel.status === "COMPLETED") {
      tierCompleted.push({
        reel,
        score: 0,
        reason: "Completed Reel",
      });
      continue;
    }

    const dismissalCount = dismissalsByReelId.get(reel.id) ?? 0;
    const { score, reason } = scoreCandidate(reel, dismissalCount, nowMs);

    if (isInCooldown(latestByReelId.get(reel.id), nowMs)) {
      if (mode === "infinite") {
        tierCooldown.push({
          reel,
          score,
          reason: `${reason} · Recently shown`,
        });
      }
      continue;
    }

    tierFresh.push({ reel, score, reason });
  }

  const byScoreDesc = (a: RediscoveryFeedItem, b: RediscoveryFeedItem) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return a.reel.savedAt.getTime() - b.reel.savedAt.getTime();
  };

  tierFresh.sort(byScoreDesc);
  tierCooldown.sort(byScoreDesc);
  tierCompleted.sort(
    (a, b) => b.reel.savedAt.getTime() - a.reel.savedAt.getTime(),
  );

  const combined =
    mode === "infinite"
      ? [...tierFresh, ...tierCooldown, ...tierCompleted]
      : tierFresh;

  const totalItems = combined.length;
  const totalPages = Math.ceil(totalItems / limit) || 1;
  const start = (page - 1) * limit;
  const paged = combined.slice(start, start + limit);

  return {
    enabled: preferences.rediscoveryEnabled,
    reels: paged,
    pagination: {
      page,
      limit,
      totalItems,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
}

/**
 * Verifies Reel ownership and logs an explicit user interaction in RediscoveryHistory.
 */
export async function interactWithRediscoveryReel(
  reelId: string,
  userId: string,
  input: RediscoveryInteractInput,
): Promise<RediscoveryHistoryRecord> {
  const reel = await findReelByIdAndUserId(reelId, userId);
  if (!reel) {
    throw new Error("Reel not found");
  }

  return createRediscoveryInteraction(userId, reelId, input.type);
}
