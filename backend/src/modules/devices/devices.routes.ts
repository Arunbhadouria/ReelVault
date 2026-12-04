import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";
import {
  deleteDeviceHandler,
  listDevicesHandler,
  registerDeviceHandler,
} from "./devices.controller.js";

const router = Router();

// List registered push notification devices
router.get("/", authenticate, listDevicesHandler);

// Register or refresh a device push token
router.post("/", authenticate, registerDeviceHandler);

// Unregister a device
router.delete("/:deviceId", authenticate, deleteDeviceHandler);

export default router;
