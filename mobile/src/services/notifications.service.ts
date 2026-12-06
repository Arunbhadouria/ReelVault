import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import type { ReelRecord } from "../types/reel.types";
import { apiRequest } from "./apiClient";

export const REMINDERS_CHANNEL_ID = "reelvault-reminders";

let handlerConfigured = false;
let reminderChannelReady = false;

/**
 * Ensures foreground notifications still show as alerts with sound while the app is open.
 */
export function configureNotificationHandler(): void {
  if (handlerConfigured) return;
  handlerConfigured = true;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/**
 * Creates the Android notification channel for per-Reel reminders (required on Android 8+).
 * Fails softly in Expo Go when the native channel manager rejects.
 */
export async function ensureAndroidReminderChannelAsync(): Promise<boolean> {
  if (Platform.OS !== "android") return false;
  if (reminderChannelReady) return true;

  try {
    await Notifications.setNotificationChannelAsync(REMINDERS_CHANNEL_ID, {
      name: "Reel Reminders",
      importance: Notifications.AndroidImportance.HIGH,
    });
    reminderChannelReady = true;
    return true;
  } catch {
    reminderChannelReady = false;
    return false;
  }
}

/**
 * Ensures notification permissions are granted, prompting the user if needed.
 */
export async function requestNotificationPermissionAsync(): Promise<boolean> {
  await ensureAndroidReminderChannelAsync();

  try {
    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted) {
      return true;
    }

    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  } catch {
    return false;
  }
}

export interface DevicePushSyncResult {
  status: "registered" | "permission-denied" | "expo-go-unsupported" | "error";
  message: string;
  pushToken?: string;
}

/**
 * Registers the device's Expo push token with the ReelVault backend (`POST /api/v1/devices`).
 * Fails gracefully inside Expo Go on Android because remote push requires a standalone EAS APK.
 */
export async function registerDevicePushTokenAsync(): Promise<DevicePushSyncResult> {
  const granted = await requestNotificationPermissionAsync();
  if (!granted) {
    return {
      status: "permission-denied",
      message:
        "Notification permission is off. Allow notifications in Android settings to enable alerts.",
    };
  }

  let pushToken: string;
  try {
    const tokenResponse = await Notifications.getExpoPushTokenAsync();
    pushToken = tokenResponse.data;
  } catch (error) {
    const rawMessage = error instanceof Error ? error.message : String(error);
    const isExpoGoOrProjectLimit =
      rawMessage.includes("Expo Go") ||
      rawMessage.includes("projectId") ||
      rawMessage.includes("Firebase") ||
      rawMessage.includes("FCM");

    if (isExpoGoOrProjectLimit) {
      return {
        status: "expo-go-unsupported",
        message:
          "Remote push tokens activate in the standalone Android APK (Step 8C). Local per-Reel reminders already work in Expo Go.",
      };
    }

    return {
      status: "error",
      message: rawMessage || "Could not read push token from this device.",
    };
  }

  try {
    await apiRequest("/devices", {
      method: "POST",
      body: {
        pushToken,
        platform: Platform.OS === "ios" ? "IOS" : "ANDROID",
      },
    });

    return {
      status: "registered",
      message: "Device synced for background Rediscovery push alerts.",
      pushToken,
    };
  } catch (error) {
    return {
      status: "error",
      message:
        error instanceof Error
          ? error.message
          : "Failed to save device push token on server.",
    };
  }
}

function reminderNotificationId(reelId: string): string {
  return `reel-reminder-${reelId}`;
}

function extractScheduledDate(
  request: Notifications.NotificationRequest,
): Date | null {
  const rawData = request.content.data as
    | { scheduledFor?: unknown }
    | undefined;
  if (typeof rawData?.scheduledFor === "string") {
    const parsed = new Date(rawData.scheduledFor);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }

  const trigger = request.trigger as
    | { timestamp?: unknown; value?: unknown; date?: unknown }
    | null
    | undefined;
  const candidate = trigger?.timestamp ?? trigger?.value ?? trigger?.date;
  if (typeof candidate === "number") {
    return new Date(candidate);
  }
  if (candidate instanceof Date) {
    return candidate;
  }

  return null;
}

/**
 * Finds the active upcoming local reminder scheduled for a specific Reel, if any.
 */
export async function getScheduledReminderForReelAsync(
  reelId: string,
): Promise<Date | null> {
  const targetId = reminderNotificationId(reelId);
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();

  for (const request of scheduled) {
    const data = request.content.data as { reelId?: unknown } | undefined;
    if (request.identifier === targetId || data?.reelId === reelId) {
      const scheduledDate = extractScheduledDate(request);
      if (scheduledDate && scheduledDate.getTime() > Date.now()) {
        return scheduledDate;
      }
    }
  }

  return null;
}

/**
 * Cancels any scheduled local reminder associated with the given Reel.
 */
export async function cancelReelReminderAsync(reelId: string): Promise<void> {
  const targetId = reminderNotificationId(reelId);
  await Notifications.cancelScheduledNotificationAsync(targetId).catch(
    () => undefined,
  );

  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const matchingIds = scheduled
    .filter((req) => {
      const data = req.content.data as { reelId?: unknown } | undefined;
      return req.identifier === targetId || data?.reelId === reelId;
    })
    .map((req) => req.identifier);

  await Promise.all(
    matchingIds.map((id) =>
      Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined),
    ),
  );
}

/**
 * Schedules a local notification directly on the device for a specific Reel and timestamp.
 */
export async function scheduleReelReminderAsync(params: {
  reel: ReelRecord;
  fireAt: Date;
}): Promise<{ identifier: string; scheduledFor: Date }> {
  const { reel, fireAt } = params;

  if (fireAt.getTime() <= Date.now() + 5_000) {
    throw new Error("Pick a reminder time in the future.");
  }

  const granted = await requestNotificationPermissionAsync();
  if (!granted) {
    throw new Error(
      "Allow notification permissions in Android settings to set reminders.",
    );
  }

  await cancelReelReminderAsync(reel.id);

  const label = reel.caption?.trim() || "Saved Instagram Reel";
  const identifier = await Notifications.scheduleNotificationAsync({
    identifier: reminderNotificationId(reel.id),
    content: {
      title: "ReelVault Reminder",
      body: label,
      sound: "default",
      data: {
        type: "REEL_REMINDER",
        reelId: reel.id,
        url: reel.normalizedUrl,
        scheduledFor: fireAt.toISOString(),
      },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: fireAt,
      ...(reminderChannelReady ? { channelId: REMINDERS_CHANNEL_ID } : {}),
    },
  });

  return { identifier, scheduledFor: fireAt };
}

/**
 * Extracts a Reel ID from a tapped notification payload if present.
 */
export function extractReelIdFromNotificationResponse(
  response: Notifications.NotificationResponse | null | undefined,
): string | null {
  if (!response) return null;

  const content = response.notification.request.content as
    | (Notifications.NotificationContent & { dataString?: unknown })
    | undefined;
  const data = content?.data as { reelId?: unknown } | undefined;
  if (typeof data?.reelId === "string" && data.reelId.length > 0) {
    return data.reelId;
  }

  if (typeof content?.dataString === "string") {
    try {
      const parsed = JSON.parse(content.dataString) as { reelId?: unknown };
      if (typeof parsed?.reelId === "string" && parsed.reelId.length > 0) {
        return parsed.reelId;
      }
    } catch {
      // Ignore malformed dataString.
    }
  }

  return null;
}
