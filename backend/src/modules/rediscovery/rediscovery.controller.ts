import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import {
  getRediscoveryFeed,
  interactWithRediscoveryReel,
} from "./rediscovery.service.js";
import {
  interactSchema,
  rediscoveryFeedQuerySchema,
} from "./rediscovery.validation.js";

const uuidSchema = z.string().uuid("Invalid UUID format");

/**
 * Returns ranked rediscovery Reel candidates for the authenticated user.
 *
 * Route: GET /api/v1/rediscovery/feed
 * Security: Bearer JWT
 */
export async function getRediscoveryFeedHandler(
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

    const queryValidation = rediscoveryFeedQuerySchema.safeParse(req.query);
    if (!queryValidation.success) {
      res.status(400).json({
        message: "Validation failed",
        errors: queryValidation.error.issues,
      });
      return;
    }

    const { limit, page, mode } = queryValidation.data;
    const result = await getRediscoveryFeed(userId, limit, { page, mode });

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

/**
 * Logs an interaction (`OPENED`, `COMPLETED`, `SKIPPED`, `DISMISSED`) on a rediscovered Reel.
 *
 * Route: POST /api/v1/rediscovery/:reelId/interact
 * Security: Bearer JWT
 */
export async function interactWithReelHandler(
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

    const reelIdValidation = uuidSchema.safeParse(req.params.reelId);
    if (!reelIdValidation.success) {
      res.status(400).json({
        message: "Invalid reel ID parameter",
        errors: reelIdValidation.error.issues,
      });
      return;
    }

    const bodyValidation = interactSchema.safeParse(req.body);
    if (!bodyValidation.success) {
      res.status(400).json({
        message: "Validation failed",
        errors: bodyValidation.error.issues,
      });
      return;
    }

    const interaction = await interactWithRediscoveryReel(
      reelIdValidation.data,
      userId,
      bodyValidation.data,
    );

    res.status(201).json({
      interaction,
    });
  } catch (error) {
    next(error);
  }
}
