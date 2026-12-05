import { prisma } from "../../database/prisma.js";
import type {
  InteractionType,
  RediscoveryFrequency,
} from "../../generated/prisma/enums.js";
import type { CustomSchedule } from "../preferences/preferences.types.js";
import type { ReelRecord } from "../reels/reels.types.js";
import type { RediscoveryHistoryRecord } from "./rediscovery.types.js";

const CANDIDATE_POOL_LIMIT = 500;

/**
 * Fetches candidate Reels owned by the user that are eligible for rediscovery.
 * Excludes ARCHIVED and UNAVAILABLE items. Includes COMPLETED items when
 * `includeCompleted` is true (used by infinite Feed mode).
 * Backed by @@index([userId, status, savedAt]).
 */
export async function findEligibleReelsForRediscovery(
  userId: string,
  includeCompleted = false,
): Promise<ReelRecord[]> {
  const rows = await prisma.reel.findMany({
    where: {
      userId,
      status: {
        in: includeCompleted
          ? ["TO_WATCH", "WATCHED", "COMPLETED"]
          : ["TO_WATCH", "WATCHED"],
      },
      availabilityStatus: {
        not: "UNAVAILABLE",
      },
    },
    orderBy: {
      savedAt: "asc",
    },
    take: CANDIDATE_POOL_LIMIT,
    include: {
      categories: {
        select: {
          category: {
            select: { id: true, name: true },
          },
        },
      },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    userId: row.userId,
    url: row.url,
    normalizedUrl: row.normalizedUrl,
    caption: row.caption,
    thumbnailUrl: row.thumbnailUrl,
    status: row.status,
    availabilityStatus: row.availabilityStatus,
    savedAt: row.savedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    categories: row.categories.map((entry) => entry.category),
  }));
}

/**
 * Fetches recent RediscoveryHistory entries for a user starting from `since`.
 * Backed by @@index([userId, shownAt]).
 */
export async function findRecentRediscoveryHistory(
  userId: string,
  since: Date,
): Promise<RediscoveryHistoryRecord[]> {
  return prisma.rediscoveryHistory.findMany({
    where: {
      userId,
      shownAt: {
        gte: since,
      },
    },
    orderBy: {
      shownAt: "desc",
    },
  });
}

/**
 * Records a user interaction in RediscoveryHistory.
 * If the interaction type is COMPLETED, atomically updates the Reel's status to COMPLETED.
 */
export async function createRediscoveryInteraction(
  userId: string,
  reelId: string,
  type: InteractionType,
): Promise<RediscoveryHistoryRecord> {
  return prisma.$transaction(async (tx) => {
    const interaction = await tx.rediscoveryHistory.create({
      data: {
        userId,
        reelId,
        interactionType: type,
      },
    });

    if (type === "COMPLETED") {
      await tx.reel.update({
        where: {
          id_userId: {
            id: reelId,
            userId,
          },
        },
        data: {
          status: "COMPLETED",
        },
      });
    }

    return interaction;
  });
}

export interface PushEligibleUserPreference {
  userId: string;
  frequency: RediscoveryFrequency;
  customSchedule: CustomSchedule | null;
}

/**
 * Fetches users who have enabled both rediscovery and push notifications
 * AND have at least one registered device with a non-null push token.
 */
export async function findUsersEligibleForPushSweep(): Promise<
  PushEligibleUserPreference[]
> {
  const rows = await prisma.userPreference.findMany({
    where: {
      rediscoveryEnabled: true,
      notificationsEnabled: true,
      user: {
        devices: {
          some: {
            pushToken: {
              not: null,
            },
          },
        },
      },
    },
    select: {
      userId: true,
      frequency: true,
      customSchedule: true,
    },
  });

  return rows.map((row) => ({
    userId: row.userId,
    frequency: row.frequency,
    customSchedule: (row.customSchedule as CustomSchedule | null) ?? null,
  }));
}

/**
 * Logs a passive push notification impression (interactionType: null)
 * so the pushed Reel enters its 14-day cooldown window.
 */
export async function recordPushImpression(
  userId: string,
  reelId: string,
): Promise<RediscoveryHistoryRecord> {
  return prisma.rediscoveryHistory.create({
    data: {
      userId,
      reelId,
      interactionType: null,
    },
  });
}
