import express from "express";
import cors from "cors";
import helmet from "helmet";
import { errorMiddleware } from "./middleware/error.middleware.js";
import authRoutes from "./modules/auth/auth.routes.js";
import userRoutes from "./modules/users/users.routes.js";
import reelRoutes from "./modules/reels/reels.routes.js";
import categoryRoutes from "./modules/categories/categories.routes.js";
import collectionRoutes from "./modules/collections/collections.routes.js";
import noteRoutes from "./modules/notes/notes.routes.js";
import preferenceRoutes from "./modules/preferences/preferences.routes.js";
import rediscoveryRoutes from "./modules/rediscovery/rediscovery.routes.js";
import deviceRoutes from "./modules/devices/devices.routes.js";

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "reelvault-api",
  });
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/reels", reelRoutes);
app.use("/api/v1/categories", categoryRoutes);
app.use("/api/v1/collections", collectionRoutes);
app.use("/api/v1/notes", noteRoutes);
app.use("/api/v1/preferences", preferenceRoutes);
app.use("/api/v1/rediscovery", rediscoveryRoutes);
app.use("/api/v1/devices", deviceRoutes);

app.use(errorMiddleware);

export default app;