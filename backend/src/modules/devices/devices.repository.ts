import { prisma } from "../../database/prisma.js";
import type { DevicePlatform } from "../../generated/prisma/enums.js";
import type { DeviceRecord } from "./devices.types.js";

/**
 * Lists all registered devices belonging to a user, newest updated first.
 * Backed by @@index([userId]).
 */
export async function findDevicesByUserId(
  userId: string,
): Promise<DeviceRecord[]> {
  return prisma.device.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
  });
}

/**
 * Idempotently registers or refreshes a device push token.
 * Because `pushToken` is globally unique, upserting transfers token ownership
 * cleanly if a new user signs in on the same physical phone.
 */
export async function upsertDeviceByPushToken(
  userId: string,
  pushToken: string,
  platform: DevicePlatform,
): Promise<DeviceRecord> {
  return prisma.device.upsert({
    where: { pushToken },
    update: {
      userId,
      platform,
    },
    create: {
      userId,
      pushToken,
      platform,
    },
  });
}

/**
 * Finds a single device while enforcing ownership via composite unique @@unique([id, userId]).
 */
export async function findDeviceByIdAndUserId(
  id: string,
  userId: string,
): Promise<DeviceRecord | null> {
  return prisma.device.findUnique({
    where: {
      id_userId: {
        id,
        userId,
      },
    },
  });
}

/**
 * Deletes a registered device owned by the user.
 * Cascades to AuthSession.deviceId if linked (or removes device record cleanly).
 */
export async function deleteDeviceByIdAndUserId(
  id: string,
  userId: string,
): Promise<DeviceRecord> {
  return prisma.device.delete({
    where: {
      id_userId: {
        id,
        userId,
      },
    },
  });
}

/**
 * Prunes stale device records whose push tokens were reported as
 * DeviceNotRegistered by Expo/FCM.
 */
export async function deleteDevicesByPushTokens(
  pushTokens: string[],
): Promise<number> {
  if (pushTokens.length === 0) {
    return 0;
  }

  const result = await prisma.device.deleteMany({
    where: {
      pushToken: {
        in: pushTokens,
      },
    },
  });

  return result.count;
}
