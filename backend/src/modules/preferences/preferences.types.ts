import type { z } from "zod";
import type { RediscoveryFrequency } from "../../generated/prisma/enums.js";
import type {
  customScheduleSchema,
  updatePreferencesSchema,
} from "./preferences.validation.js";

export type CustomSchedule = z.infer<typeof customScheduleSchema>;
export type UpdatePreferencesInput = z.infer<typeof updatePreferencesSchema>;

export interface UserPreferenceRecord {
  userId: string;
  rediscoveryEnabled: boolean;
  frequency: RediscoveryFrequency;
  customSchedule: CustomSchedule | null;
  notificationsEnabled: boolean;
  updatedAt: Date;
}
