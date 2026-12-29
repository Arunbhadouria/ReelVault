import "dotenv/config";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import app from "../../src/app.js";
import { prisma } from "../../src/database/prisma.js";

export interface TestServerHandle {
  baseUrl: string;
  close: () => Promise<void>;
}

export async function startTestServer(): Promise<TestServerHandle> {
  await prisma.$connect();

  const server: Server = await new Promise((resolve) => {
    const instance = app.listen(0, "127.0.0.1", () => resolve(instance));
  });

  const { port } = server.address() as AddressInfo;

  return {
    baseUrl: `http://127.0.0.1:${port}/api/v1`,
    close: async () => {
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    },
  };
}

export async function disconnectTestDb(): Promise<void> {
  await prisma.$disconnect();
}

export async function cleanupUsersByEmail(emails: string[]): Promise<void> {
  if (emails.length === 0) return;
  await prisma.user.deleteMany({
    where: { email: { in: emails } },
  });
}

export async function requestJson<T = unknown>(
  baseUrl: string,
  path: string,
  options: { method?: string; token?: string; body?: unknown } = {},
): Promise<{ status: number; body: T }> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const text = await res.text();
  const parsed = (text ? JSON.parse(text) : undefined) as T;
  return { status: res.status, body: parsed };
}

export async function registerAndSignIn(
  baseUrl: string,
  tag: string,
): Promise<{
  email: string;
  userId: string;
  accessToken: string;
  refreshToken: string;
}> {
  const email = `${tag}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}@test.reelvault.local`;
  const password = "TestPassword123!";

  const reg = await requestJson<{ user: { id: string } }>(
    baseUrl,
    "/auth/register",
    { method: "POST", body: { email, password } },
  );
  if (reg.status !== 201) {
    throw new Error(`Test register failed (${reg.status})`);
  }

  const login = await requestJson<{
    data: { accessToken: string; refreshToken: string };
  }>(baseUrl, "/auth/login", { method: "POST", body: { email, password } });
  if (login.status !== 200) {
    throw new Error(`Test login failed (${login.status})`);
  }

  return {
    email,
    userId: reg.body.user.id,
    accessToken: login.body.data.accessToken,
    refreshToken: login.body.data.refreshToken,
  };
}
