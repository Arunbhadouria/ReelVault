import { z } from "zod";
import { InteractionType } from "../../generated/prisma/enums.js";

/**
 * Query validation for GET /api/v1/rediscovery/feed
 */
export const rediscoveryFeedQuerySchema = z.object({
  limit: z.coerce
    .number()
    .int("limit must be an integer")
    .min(1, "limit must be between 1 and 20")
    .max(20, "limit must not exceed 20")
    .default(5),
});

/**
 * Request body validation for POST /api/v1/rediscovery/:reelId/interact
 */
export const interactSchema = z
  .object({
    type: z.enum(InteractionType),
  })
  .strict();
