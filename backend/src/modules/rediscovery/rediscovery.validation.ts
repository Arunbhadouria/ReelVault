import { z } from "zod";
import { InteractionType } from "../../generated/prisma/enums.js";

/**
 * Query validation for GET /api/v1/rediscovery/feed
 */
export const rediscoveryFeedQuerySchema = z.object({
  limit: z.coerce
    .number()
    .int("limit must be an integer")
    .min(1, "limit must be between 1 and 50")
    .max(50, "limit must not exceed 50")
    .default(5),
  page: z.coerce
    .number()
    .int("page must be an integer")
    .min(1, "page must be at least 1")
    .default(1),
  mode: z.enum(["strict", "infinite"]).default("strict"),
});

/**
 * Request body validation for POST /api/v1/rediscovery/:reelId/interact
 */
export const interactSchema = z
  .object({
    type: z.enum(InteractionType),
  })
  .strict();
