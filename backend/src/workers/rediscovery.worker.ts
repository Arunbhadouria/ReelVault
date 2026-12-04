import { Worker, type Job } from "bullmq";
import { getBullMqConnectionOptions } from "../config/redis.js";
import {
  deleteDevicesByPushTokens,
  findDevicesByUserId,
} from "../modules/devices/devices.repository.js";
import {
  findUsersEligibleForPushSweep,
  recordPushImpression,
  type PushEligibleUserPreference,
} from "../modules/rediscovery/rediscovery.repository.js";
import { getRediscoveryFeed } from "../modules/rediscovery/rediscovery.service.js";
import {
  enqueueUserRediscoveryNotification,
  REDISCOVERY_JOB_NAMES,
  REDISCOVERY_QUEUE_NAME,
  registerRediscoveryScheduler,
  type HourlySweepJobData,
  type RediscoveryJobData,
  type RediscoveryJobName,
  type UserPushJobData,
} from "../queues/rediscovery.queue.js";
import {
  sendExpoPushNotifications,
  type ExpoPushMessage,
} from "./expoPush.client.js";

const DEFAULT_PUSH_HOUR_UTC = 14;
const WEEKLY_PUSH_DAY_UTC = 1; // Monday
const WORKER_CONCURRENCY = 5;

/**
 * Evaluates whether a user's schedule matches the given UTC timestamp hour/day.
 */
export function shouldNotifyUserAtUtc(
  pref: PushEligibleUserPreference,
  nowUtc: Date,
): boolean {
  const currentHour = nowUtc.getUTCHours();
  const currentDay = nowUtc.getUTCDay();

  switch (pref.frequency) {
    case "DAILY":
      return currentHour === DEFAULT_PUSH_HOUR_UTC;
    case "WEEKLY":
      return (
        currentDay === WEEKLY_PUSH_DAY_UTC &&
        currentHour === DEFAULT_PUSH_HOUR_UTC
      );
    case "CUSTOM":
      if (!pref.customSchedule) {
        return false;
      }
      return (
        pref.customSchedule.preferredHourUtc === currentHour &&
        pref.customSchedule.daysOfWeek.includes(currentDay)
      );
    default:
      return false;
  }
}

async function handleHourlySweep(data: HourlySweepJobData): Promise<void> {
  const nowUtc = data.triggeredAtUtc
    ? new Date(data.triggeredAtUtc)
    : new Date();
  const windowKey = nowUtc.toISOString().slice(0, 13);

  const eligibleUsers = await findUsersEligibleForPushSweep();
  let enqueuedCount = 0;

  for (const pref of eligibleUsers) {
    if (shouldNotifyUserAtUtc(pref, nowUtc)) {
      await enqueueUserRediscoveryNotification(pref.userId, windowKey);
      enqueuedCount += 1;
    }
  }

  console.log(
    `[RediscoveryWorker] Hourly sweep ${windowKey} queued ${enqueuedCount}/${eligibleUsers.length} user notification(s)`,
  );
}

async function handleSendUserPush(data: UserPushJobData): Promise<void> {
  const { userId } = data;

  const feed = await getRediscoveryFeed(userId, 1);
  const topCandidate = feed.reels[0];
  if (!feed.enabled || !topCandidate) {
    return;
  }

  const devices = await findDevicesByUserId(userId);
  const pushTokens = devices
    .map((d) => d.pushToken)
    .filter((token): token is string => typeof token === "string" && token.length > 0);

  if (pushTokens.length === 0) {
    return;
  }

  const { reel, reason } = topCandidate;
  const bodyText = reel.caption
    ? reel.caption.slice(0, 120)
    : reason;

  const messages: ExpoPushMessage[] = pushTokens.map((token) => ({
    to: token,
    title: "Time for a ReelVault Rediscovery",
    body: bodyText,
    sound: "default",
    data: {
      type: "REDISCOVERY_REEL",
      reelId: reel.id,
      url: reel.normalizedUrl,
    },
  }));

  const result = await sendExpoPushNotifications(messages);

  if (result.unregisteredTokens.length > 0) {
    const pruned = await deleteDevicesByPushTokens(result.unregisteredTokens);
    console.log(
      `[RediscoveryWorker] Pruned ${pruned} unregistered device token(s) for user ${userId}`,
    );
  }

  if (result.acceptedCount > 0) {
    await recordPushImpression(userId, reel.id);
  }
}

async function processRediscoveryJob(
  job: Job<RediscoveryJobData, void, RediscoveryJobName>,
): Promise<void> {
  if (job.name === REDISCOVERY_JOB_NAMES.HOURLY_SWEEP) {
    await handleHourlySweep(job.data as HourlySweepJobData);
    return;
  }

  if (job.name === REDISCOVERY_JOB_NAMES.SEND_USER_PUSH) {
    await handleSendUserPush(job.data as UserPushJobData);
  }
}

let workerInstance: Worker<
  RediscoveryJobData,
  void,
  RediscoveryJobName
> | null = null;

/**
 * Registers the recurring hourly cron scheduler and starts the BullMQ Worker.
 */
export async function startRediscoveryWorker(): Promise<void> {
  if (workerInstance) {
    return;
  }

  await registerRediscoveryScheduler();

  workerInstance = new Worker<RediscoveryJobData, void, RediscoveryJobName>(
    REDISCOVERY_QUEUE_NAME,
    processRediscoveryJob,
    {
      connection: getBullMqConnectionOptions(),
      concurrency: WORKER_CONCURRENCY,
    },
  );

  workerInstance.on("failed", (job, err) => {
    console.error(
      `[RediscoveryWorker] Job ${job?.id ?? "unknown"} (${job?.name ?? "unknown"}) failed:`,
      err,
    );
  });

  workerInstance.on("error", (err) => {
    console.error("[RediscoveryWorker] Worker error:", err);
  });

  console.log(
    "[RediscoveryWorker] BullMQ scheduler & push notification worker started",
  );
}

/**
 * Gracefully stops the BullMQ Worker so active jobs can finish before exit.
 */
export async function stopRediscoveryWorker(): Promise<void> {
  if (workerInstance) {
    await workerInstance.close();
    workerInstance = null;
  }
}
