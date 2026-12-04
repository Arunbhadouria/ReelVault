import {
  deleteDeviceByIdAndUserId,
  findDeviceByIdAndUserId,
  findDevicesByUserId,
  upsertDeviceByPushToken,
} from "./devices.repository.js";
import type { DeviceRecord, RegisterDeviceInput } from "./devices.types.js";

/**
 * Returns all push notification devices registered to the user.
 */
export async function listUserDevices(userId: string): Promise<DeviceRecord[]> {
  return findDevicesByUserId(userId);
}

/**
 * Idempotently registers or refreshes an Expo/FCM device push token.
 */
export async function registerDevice(
  userId: string,
  input: RegisterDeviceInput,
): Promise<DeviceRecord> {
  return upsertDeviceByPushToken(userId, input.pushToken, input.platform);
}

/**
 * Unregisters a device after verifying ownership.
 */
export async function unregisterDevice(
  deviceId: string,
  userId: string,
): Promise<void> {
  const existing = await findDeviceByIdAndUserId(deviceId, userId);
  if (!existing) {
    throw new Error("Device not found");
  }

  await deleteDeviceByIdAndUserId(deviceId, userId);
}
