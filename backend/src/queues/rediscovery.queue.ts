import { Queue } from "bullmq";
import { getBullMqConnectionOptions } from "../config/redis.js";

export const REDISCOVERY_QUEUE_NAME = "rediscovery-notifications";

export const REDISCOVERY_JOB_NAMES = {
  HOURLY_SWEEP: "hourly-rediscovery-sweep",
  SEND_USER_PUSH: "send-user-rediscovery",
} as const;

export interface HourlySweepJobData {
  triggeredAtUtc?: string;
}

export interface UserPushJobData {
  userId: string;
  windowKey: string;
}

export type RediscoveryJobData = HourlySweepJobData | UserPushJobData;

export type RediscoveryJobName =
  (typeof REDISCOVERY_JOB_NAMES)[keyof typeof REDISCOVERY_JOB_NAMES];

let queueInstance: Queue<RediscoveryJobData, void, RediscoveryJobName> | null =
  null;

/**
 * Lazily returns the shared BullMQ Queue for rediscovery notifications.
 */
export function getRediscoveryQueue(): Queue<
  RediscoveryJobData,
  void,
  RediscoveryJobName
> {
  if (!queueInstance) {
    queueInstance = new Queue<RediscoveryJobData, void, RediscoveryJobName>(
      REDISCOVERY_QUEUE_NAME,
      {
        connection: getBullMqConnectionOptions(),
        defaultJobOptions: {
          attempts: 3,
          backoff: {
            type: "exponential",
            delay: 5000,
          },
          removeOnComplete: 100,
          removeOnFail: 200,
        },
      },
    );
  }

  return queueInstance;
}

/**
 * Registers (or updates idempotently) the hourly UTC cron job scheduler
 * that fans out rediscovery push notifications to eligible users.
 */
export async function registerRediscoveryScheduler(): Promise<void> {
  const queue = getRediscoveryQueue();
  await queue.upsertJobScheduler(
    "hourly-rediscovery-sweep",
    {
      pattern: "0 * * * *",
    },
    {
      name: REDISCOVERY_JOB_NAMES.HOURLY_SWEEP,
      data: {},
    },
  );
}

/**
 * Enqueues a deduplicated per-user push delivery job for a specific UTC hour window.
 * BullMQ ignores duplicate additions sharing the same deterministic jobId.
 */
export async function enqueueUserRediscoveryNotification(
  userId: string,
  windowKey: string,
): Promise<void> {
  const queue = getRediscoveryQueue();
  const jobId = `rediscovery-${userId}-${windowKey}`;

  await queue.add(
    REDISCOVERY_JOB_NAMES.SEND_USER_PUSH,
    { userId, windowKey },
    { jobId },
  );
}

/**
 * Gracefully closes the queue connection on shutdown.
 */
export async function closeRediscoveryQueue(): Promise<void> {
  if (queueInstance) {
    await queueInstance.close();
    queueInstance = null;
  }
}
