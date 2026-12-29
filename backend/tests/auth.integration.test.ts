import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  cleanupUsersByEmail,
  disconnectTestDb,
  registerAndSignIn,
  requestJson,
  startTestServer,
  type TestServerHandle,
} from "./helpers/testApp.js";

describe("Auth API integration", () => {
  let server: TestServerHandle;
  const createdEmails: string[] = [];

  beforeAll(async () => {
    server = await startTestServer();
  });

  afterAll(async () => {
    await cleanupUsersByEmail(createdEmails);
    await server.close();
    await disconnectTestDb();
  });

  it("registers, blocks duplicate emails with 409, and rejects bad passwords", async () => {
    const email = `auth_${Date.now()}@test.reelvault.local`;
    createdEmails.push(email);

    const reg1 = await requestJson(server.baseUrl, "/auth/register", {
      method: "POST",
      body: { email, password: "TestPassword123!" },
    });
    expect(reg1.status).toBe(201);

    const reg2 = await requestJson(server.baseUrl, "/auth/register", {
      method: "POST",
      body: { email, password: "TestPassword123!" },
    });
    expect(reg2.status).toBe(409);

    const badLogin = await requestJson(server.baseUrl, "/auth/login", {
      method: "POST",
      body: { email, password: "WrongPassword123!" },
    });
    expect(badLogin.status).toBe(401);
  });

  it("rotates refresh tokens and blocks reuse of the old refresh token", async () => {
    const user = await registerAndSignIn(server.baseUrl, "refresh_test");
    createdEmails.push(user.email);

    const meNoToken = await requestJson(server.baseUrl, "/users/me");
    expect(meNoToken.status).toBe(401);

    const meValid = await requestJson(server.baseUrl, "/users/me", {
      token: user.accessToken,
    });
    expect(meValid.status).toBe(200);

    // Rotate refresh token once -> succeeds (200)
    const rotated = await requestJson<{
      data: { accessToken: string; refreshToken: string };
    }>(server.baseUrl, "/auth/refresh", {
      method: "POST",
      body: { refreshToken: user.refreshToken },
    });
    expect(rotated.status).toBe(200);
    expect(rotated.body.data.refreshToken).not.toBe(user.refreshToken);

    // Reusing the OLD refresh token -> rejected (401)
    const replay = await requestJson(server.baseUrl, "/auth/refresh", {
      method: "POST",
      body: { refreshToken: user.refreshToken },
    });
    expect(replay.status).toBe(401);
  });
});
