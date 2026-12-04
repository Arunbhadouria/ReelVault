import type { Request, Response, NextFunction } from "express";
import {
  getPreferences,
  updatePreferences,
} from "./preferences.service.js";
import { updatePreferencesSchema } from "./preferences.validation.js";

/**
 * Retrieves the authenticated user's rediscovery and notification preferences.
 *
 * Route: GET /api/v1/preferences
 * Security: Bearer JWT
 */
export async function getPreferencesHandler(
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

    const preference = await getPreferences(userId);

    res.status(200).json({
      preference,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Partially updates the authenticated user's rediscovery and notification preferences.
 *
 * Route: PATCH /api/v1/preferences
 * Security: Bearer JWT
 */
export async function updatePreferencesHandler(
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

    const bodyValidation = updatePreferencesSchema.safeParse(req.body);
    if (!bodyValidation.success) {
      res.status(400).json({
        message: "Validation failed",
        errors: bodyValidation.error.issues,
      });
      return;
    }

    const preference = await updatePreferences(userId, bodyValidation.data);

    res.status(200).json({
      preference,
    });
  } catch (error) {
    next(error);
  }
}
