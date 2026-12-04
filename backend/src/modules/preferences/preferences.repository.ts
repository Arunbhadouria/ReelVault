import { prisma } from "../../database/prisma.js";
import { Prisma } from "../../generated/prisma/client.js";
import type { RediscoveryFrequency } from "../../generated/prisma/enums.js";
import type {
  CustomSchedule,
  UpdatePreferencesInput,
  UserPreferenceRecord,
} from "./preferences.types.js";

function mapPreferenceRecord(record: {
  userId: string;
  rediscoveryEnabled: boolean;
  frequency: RediscoveryFrequency;
  customSchedule: Prisma.JsonValue | null;
  notificationsEnabled: boolean;
  updatedAt: Date;
}): UserPreferenceRecord {
  return {
    userId: record.userId,
    rediscoveryEnabled: record.rediscoveryEnabled,
    frequency: record.frequency,
    customSchedule: (record.customSchedule as CustomSchedule | null) ?? null,
    notificationsEnabled: record.notificationsEnabled,
    updatedAt: record.updatedAt,
  };
}

/**
 * Retrieves the user's preferences, atomically initializing defaults if no row exists.
 * Uses upsert with an empty update so concurrent GET requests cannot collide.
 */
export async function getOrCreateUserPreferences(
  userId: string,
): Promise<UserPreferenceRecord> {
  const pref = await prisma.userPreference.upsert({
    where: { userId },
    update: {},
    create: {
      userId,
    },
  });

  return mapPreferenceRecord(pref);
}

/**
 * Updates user preferences, converting nullable customSchedule to Prisma.JsonNull when cleared.
 * Explicitly constructs updateData to satisfy exactOptionalPropertyTypes.
 */
export async function updateUserPreferences(
  userId: string,
  data: UpdatePreferencesInput,
): Promise<UserPreferenceRecord> {
  const updateData: Prisma.UserPreferenceUncheckedUpdateInput = {};

  if (data.rediscoveryEnabled !== undefined) {
    updateData.rediscoveryEnabled = data.rediscoveryEnabled;
  }
  if (data.frequency !== undefined) {
    updateData.frequency = data.frequency;
  }
  if (data.notificationsEnabled !== undefined) {
    updateData.notificationsEnabled = data.notificationsEnabled;
  }
  if (data.customSchedule !== undefined) {
    updateData.customSchedule =
      data.customSchedule === null
        ? Prisma.JsonNull
        : (data.customSchedule as Prisma.InputJsonValue);
  }

  const updated = await prisma.userPreference.update({
    where: { userId },
    data: updateData,
  });

  return mapPreferenceRecord(updated);
}
