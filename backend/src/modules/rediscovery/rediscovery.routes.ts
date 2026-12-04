import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";
import {
  getRediscoveryFeedHandler,
  interactWithReelHandler,
} from "./rediscovery.controller.js";

const router = Router();

// Retrieve personalized rediscovery feed
router.get("/feed", authenticate, getRediscoveryFeedHandler);

// Record user interaction with a rediscovered Reel
router.post("/:reelId/interact", authenticate, interactWithReelHandler);

export default router;
