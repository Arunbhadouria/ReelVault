import type { ConnectionOptions } from "bullmq";
import { Redis } from "ioredis";

const DEFAULT_REDIS_URL = "redis://localhost:6379";

export function getRedisUrl(): string {
  return process.env.REDIS_URL || DEFAULT_REDIS_URL;
}

/**
 * Parses REDIS_URL into BullMQ-compatible ConnectionOptions.
 * Sets maxRetriesPerRequest: null as required by BullMQ Workers.
 */
export function getBullMqConnectionOptions(): ConnectionOptions {
  const rawUrl = getRedisUrl();
  const parsed = new URL(rawUrl);

  const options: ConnectionOptions = {
    host: parsed.hostname || "localhost",
    port: parsed.port ? Number(parsed.port) : 6379,
    maxRetriesPerRequest: null,
  };

  if (parsed.username) {
    options.username = decodeURIComponent(parsed.username);
  }
  if (parsed.password) {
    options.password = decodeURIComponent(parsed.password);
  }
  if (parsed.pathname && parsed.pathname.length > 1) {
    const dbIndex = Number(parsed.pathname.slice(1));
    if (!Number.isNaN(dbIndex)) {
      options.db = dbIndex;
    }
  }
  if (parsed.protocol === "rediss:") {
    options.tls = {};
  }

  return options;
}

/**
 * Probes Redis availability at startup with a short timeout so the REST API
 * can degrade gracefully if Docker Redis is not running.
 */
export async function checkRedisConnection(): Promise<boolean> {
  const client = new Redis(getRedisUrl(), {
    lazyConnect: true,
    connectTimeout: 2000,
    maxRetriesPerRequest: 1,
    retryStrategy: () => null,
  });

  // Prevent unhandled error event crashes when Redis is offline
  client.on("error", () => {});

  try {
    await client.connect();
    const pong = await client.ping();
    return pong === "PONG";
  } catch {
    return false;
  } finally {
    client.disconnect();
  }
}
