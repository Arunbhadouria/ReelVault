import {
  getOrCreateUserPreferences,
  updateUserPreferences,
} from "./preferences.repository.js";
import type {
  UpdatePreferencesInput,
  UserPreferenceRecord,
} from "./preferences.types.js";

/**
 * Returns the user's rediscovery & notification preferences,
 * lazily creating default settings on first access.
 */
export async function getPreferences(
  userId: string,
): Promise<UserPreferenceRecord> {
  return getOrCreateUserPreferences(userId);
}

/**
 * Partially updates user preferences while enforcing cross-field invariants:
 * CUSTOM frequency requires a non-null customSchedule.
 */
export async function updatePreferences(
  userId: string,
  input: UpdatePreferencesInput,
): Promise<UserPreferenceRecord> {
  const current = await getOrCreateUserPreferences(userId);

  const nextFrequency = input.frequency ?? current.frequency;
  const nextSchedule =
    input.customSchedule !== undefined
      ? input.customSchedule
      : current.customSchedule;

  if (nextFrequency === "CUSTOM" && !nextSchedule) {
    throw new Error("customSchedule is required when frequency is CUSTOM");
  }

  return updateUserPreferences(userId, input);
}
