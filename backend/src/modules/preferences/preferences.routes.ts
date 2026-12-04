import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";
import {
  getPreferencesHandler,
  updatePreferencesHandler,
} from "./preferences.controller.js";

const router = Router();

// Retrieve (or lazily initialize) user rediscovery & notification preferences
router.get("/", authenticate, getPreferencesHandler);

// Partially update user rediscovery & notification preferences
router.patch("/", authenticate, updatePreferencesHandler);

export default router;
