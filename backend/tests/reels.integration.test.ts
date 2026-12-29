import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  cleanupUsersByEmail,
  disconnectTestDb,
  registerAndSignIn,
  requestJson,
  startTestServer,
  type TestServerHandle,
} from "./helpers/testApp.js";

describe("Reels, Search & Multi-Tenant Privacy integration", () => {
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

  it("deduplicates same Reel with different tracking params", async () => {
    const user = await registerAndSignIn(server.baseUrl, "reels_dup");
    createdEmails.push(user.email);

    const first = await requestJson<{ reel: { id: string; normalizedUrl: string } }>(
      server.baseUrl,
      "/reels",
      {
        method: "POST",
        token: user.accessToken,
        body: {
          url: "https://www.instagram.com/reel/TESTCODE123/?igsh=abc",
          caption: "Garlic butter pasta recipe",
          thumbnailUrl: "https://example.com/thumb.jpg",
        },
      },
    );
    expect(first.status).toBe(201);

    const second = await requestJson<{ reel: { id: string } }>(
      server.baseUrl,
      "/reels",
      {
        method: "POST",
        token: user.accessToken,
        body: {
          url: "https://instagram.com/reels/TESTCODE123/?utm_source=copy",
          thumbnailUrl: "https://example.com/thumb.jpg",
        },
      },
    );
    expect(second.status).toBe(200);
    expect(second.body.reel.id).toBe(first.body.reel.id);
  });

  it("searches Reels by caption and private note text", async () => {
    const user = await registerAndSignIn(server.baseUrl, "reels_search");
    createdEmails.push(user.email);

    const pasta = await requestJson<{ reel: { id: string } }>(
      server.baseUrl,
      "/reels",
      {
        method: "POST",
        token: user.accessToken,
        body: {
          url: "https://www.instagram.com/reel/SEARCH111/",
          caption: "Crispy garlic pasta",
          thumbnailUrl: "https://example.com/thumb1.jpg",
        },
      },
    );
    const workout = await requestJson<{ reel: { id: string } }>(
      server.baseUrl,
      "/reels",
      {
        method: "POST",
        token: user.accessToken,
        body: {
          url: "https://www.instagram.com/reel/SEARCH222/",
          caption: "Morning shoulder routine",
          thumbnailUrl: "https://example.com/thumb2.jpg",
        },
      },
    );

    const noteRes = await requestJson(
      server.baseUrl,
      `/reels/${workout.body.reel.id}/notes`,
      {
        method: "POST",
        token: user.accessToken,
        body: { content: "Remember warm up sets with light dumbbells" },
      },
    );
    expect(noteRes.status).toBe(201);

    // Search matching caption
    const byCaption = await requestJson<{ items: Array<{ id: string }> }>(
      server.baseUrl,
      "/reels?q=pasta",
      { token: user.accessToken },
    );
    expect(byCaption.status).toBe(200);
    expect(byCaption.body.items.map((r) => r.id)).toEqual([pasta.body.reel.id]);

    // Search matching private note text
    const byNote = await requestJson<{ items: Array<{ id: string }> }>(
      server.baseUrl,
      "/reels?q=dumbbells",
      { token: user.accessToken },
    );
    expect(byNote.status).toBe(200);
    expect(byNote.body.items.map((r) => r.id)).toEqual([workout.body.reel.id]);

    // Search matching nothing
    const empty = await requestJson<{ items: Array<{ id: string }> }>(
      server.baseUrl,
      "/reels?q=nonexistentword",
      { token: user.accessToken },
    );
    expect(empty.status).toBe(200);
    expect(empty.body.items).toHaveLength(0);
  });

  it("blocks User B from viewing or deleting User A's Reel", async () => {
    const userA = await registerAndSignIn(server.baseUrl, "owner_a");
    const userB = await registerAndSignIn(server.baseUrl, "other_b");
    createdEmails.push(userA.email, userB.email);

    const saved = await requestJson<{ reel: { id: string } }>(
      server.baseUrl,
      "/reels",
      {
        method: "POST",
        token: userA.accessToken,
        body: {
          url: "https://www.instagram.com/reel/PRIVATE999/",
          caption: "Private recipe",
          thumbnailUrl: "https://example.com/thumb3.jpg",
        },
      },
    );

    const getAttempt = await requestJson(
      server.baseUrl,
      `/reels/${saved.body.reel.id}`,
      { token: userB.accessToken },
    );
    expect(getAttempt.status).toBe(404);

    const deleteAttempt = await requestJson(
      server.baseUrl,
      `/reels/${saved.body.reel.id}`,
      { method: "DELETE", token: userB.accessToken },
    );
    expect(deleteAttempt.status).toBe(404);
  });
});
