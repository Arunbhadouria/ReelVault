import { apiRequest } from "../../services/apiClient";

export type RediscoveryFrequency = "DAILY" | "WEEKLY" | "CUSTOM";

export interface CustomSchedule {
  preferredHourUtc: number;
  daysOfWeek: number[];
}

export interface UserPreferenceRecord {
  userId: string;
  rediscoveryEnabled: boolean;
  frequency: RediscoveryFrequency;
  customSchedule: CustomSchedule | null;
  notificationsEnabled: boolean;
  updatedAt: string;
}

export interface UpdatePreferencesPayload {
  rediscoveryEnabled?: boolean;
  frequency?: RediscoveryFrequency;
  customSchedule?: CustomSchedule | null;
  notificationsEnabled?: boolean;
}

export async function fetchPreferences(): Promise<UserPreferenceRecord> {
  const response = await apiRequest<{ preference: UserPreferenceRecord }>(
    "/preferences",
  );
  return response.preference;
}

export async function updatePreferences(
  payload: UpdatePreferencesPayload,
): Promise<UserPreferenceRecord> {
  const response = await apiRequest<{ preference: UserPreferenceRecord }>(
    "/preferences",
    {
      method: "PATCH",
      body: payload,
    },
  );
  return response.preference;
}
