import { prisma } from "../../database/prisma.js";
import type {
  InteractionType,
  RediscoveryFrequency,
} from "../../generated/prisma/enums.js";
import type { CustomSchedule } from "../preferences/preferences.types.js";
import type { ReelRecord } from "../reels/reels.types.js";
import type { RediscoveryHistoryRecord } from "./rediscovery.types.js";

const CANDIDATE_POOL_LIMIT = 250;

/**
 * Fetches candidate Reels owned by the user that are eligible for rediscovery.
 * Excludes ARCHIVED, COMPLETED, and UNAVAILABLE items.
 * Backed by @@index([userId, status, savedAt]).
 */
export async function findEligibleReelsForRediscovery(
  userId: string,
): Promise<ReelRecord[]> {
  return prisma.reel.findMany({
    where: {
      userId,
      status: {
        in: ["TO_WATCH", "WATCHED"],
      },
      availabilityStatus: {
        not: "UNAVAILABLE",
      },
    },
    orderBy: {
      savedAt: "asc",
    },
    take: CANDIDATE_POOL_LIMIT,
  });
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
