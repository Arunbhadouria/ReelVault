import "dotenv/config";
import app from "./app.js";
import { checkRedisConnection } from "./config/redis.js";
import { prisma } from "./database/prisma.js";
import { closeRediscoveryQueue } from "./queues/rediscovery.queue.js";
import {
  startRediscoveryWorker,
  stopRediscoveryWorker,
} from "./workers/rediscovery.worker.js";

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await prisma.$connect();
    console.log("PostgreSQL connected successfully");

    const redisReady = await checkRedisConnection();
    if (redisReady) {
      await startRediscoveryWorker();
    } else {
      console.warn(
        "Redis unavailable - background workers disabled. Start Redis to enable scheduled push notifications.",
      );
    }

    const server = app.listen(PORT, () => {
      console.log(`ReelVault API running on port ${PORT}`);
    });

    const shutdown = async (signal: string) => {
      console.log(`Received ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        await stopRediscoveryWorker();
        await closeRediscoveryQueue();
        await prisma.$disconnect();
        process.exit(0);
      });
    };

    process.on("SIGINT", () => void shutdown("SIGINT"));
    process.on("SIGTERM", () => void shutdown("SIGTERM"));
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

startServer();