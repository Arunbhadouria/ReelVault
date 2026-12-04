import { z } from "zod";

export const customScheduleSchema = z
  .object({
    preferredHourUtc: z
      .number()
      .int("preferredHourUtc must be an integer")
      .min(0, "preferredHourUtc must be between 0 and 23")
      .max(23, "preferredHourUtc must be between 0 and 23"),
    daysOfWeek: z
      .array(
        z
          .number()
          .int("Day of week must be an integer")
          .min(0, "Day of week must be between 0 (Sunday) and 6 (Saturday)")
          .max(6, "Day of week must be between 0 (Sunday) and 6 (Saturday)"),
      )
      .min(1, "daysOfWeek must contain at least one day")
      .max(7, "daysOfWeek must not exceed 7 days")
      .refine((days) => new Set(days).size === days.length, {
        message: "daysOfWeek must not contain duplicate values",
      }),
  })
  .strict();

export const updatePreferencesSchema = z
  .object({
    rediscoveryEnabled: z.boolean().optional(),
    frequency: z.enum(["DAILY", "WEEKLY", "CUSTOM"]).optional(),
    customSchedule: customScheduleSchema.nullable().optional(),
    notificationsEnabled: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one preference field must be provided",
  });
