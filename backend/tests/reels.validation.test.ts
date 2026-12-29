import { describe, expect, it } from "vitest";
import {
  createReelSchema,
  normalizeInstagramUrl,
  reelsQuerySchema,
} from "../src/modules/reels/reels.validation.js";

describe("normalizeInstagramUrl", () => {
  it("cleans tracking params and keeps the shortcode", () => {
    const result = normalizeInstagramUrl(
      "https://www.instagram.com/reel/ABC123_xy/?igsh=foo&utm_source=ig_web_copy_link",
    );
    expect(result).toBe("https://www.instagram.com/reels/ABC123_xy/");
  });

  it("handles /p/ post links and returns null for non-Instagram URLs", () => {
    expect(normalizeInstagramUrl("https://instagram.com/p/POST99/")).toBe(
      "https://www.instagram.com/reels/POST99/",
    );
    expect(normalizeInstagramUrl("https://youtube.com/watch?v=123")).toBeNull();
  });
});

describe("createReelSchema & reelsQuerySchema", () => {
  it("rejects non-Instagram links when saving", () => {
    const parsed = createReelSchema.safeParse({ url: "https://google.com" });
    expect(parsed.success).toBe(false);
  });

  it("trims search query q, ignores blank spaces, and rejects >100 chars", () => {
    expect(reelsQuerySchema.parse({ q: "  pasta  " }).q).toBe("pasta");
    expect(reelsQuerySchema.parse({ q: "   " }).q).toBeUndefined();
    expect(reelsQuerySchema.safeParse({ q: "a".repeat(101) }).success).toBe(
      false,
    );
  });
});
