import { z } from "zod";
import { DevicePlatform } from "../../generated/prisma/enums.js";

/**
 * Request body validation for POST /api/v1/devices
 */
export const registerDeviceSchema = z
  .object({
    pushToken: z
      .string()
      .trim()
      .min(1, "pushToken is required")
      .max(500, "pushToken must not exceed 500 characters"),
    platform: z.enum(DevicePlatform),
  })
  .strict();
