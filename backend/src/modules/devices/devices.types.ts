import type { z } from "zod";
import type { DevicePlatform } from "../../generated/prisma/enums.js";
import type { registerDeviceSchema } from "./devices.validation.js";

export type RegisterDeviceInput = z.infer<typeof registerDeviceSchema>;

export interface DeviceRecord {
  id: string;
  userId: string;
  pushToken: string | null;
  platform: DevicePlatform;
  createdAt: Date;
  updatedAt: Date;
}
