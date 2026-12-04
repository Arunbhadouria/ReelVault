import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import {
  listUserDevices,
  registerDevice,
  unregisterDevice,
} from "./devices.service.js";
import { registerDeviceSchema } from "./devices.validation.js";

const uuidSchema = z.string().uuid("Invalid UUID format");

/**
 * Lists all devices registered to the authenticated user.
 *
 * Route: GET /api/v1/devices
 * Security: Bearer JWT
 */
export async function listDevicesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.userId;
    if (!userId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    const devices = await listUserDevices(userId);

    res.status(200).json({
      devices,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Registers or refreshes a push notification device token for the authenticated user.
 *
 * Route: POST /api/v1/devices
 * Security: Bearer JWT
 */
export async function registerDeviceHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.userId;
    if (!userId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    const bodyValidation = registerDeviceSchema.safeParse(req.body);
    if (!bodyValidation.success) {
      res.status(400).json({
        message: "Validation failed",
        errors: bodyValidation.error.issues,
      });
      return;
    }

    const device = await registerDevice(userId, bodyValidation.data);

    res.status(200).json({
      device,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Unregisters a device belonging to the authenticated user.
 *
 * Route: DELETE /api/v1/devices/:deviceId
 * Security: Bearer JWT
 */
export async function deleteDeviceHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.userId;
    if (!userId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    const deviceIdValidation = uuidSchema.safeParse(req.params.deviceId);
    if (!deviceIdValidation.success) {
      res.status(400).json({
        message: "Invalid device ID parameter",
        errors: deviceIdValidation.error.issues,
      });
      return;
    }

    await unregisterDevice(deviceIdValidation.data, userId);

    res.status(204).send();
  } catch (error) {
    next(error);
  }
}
