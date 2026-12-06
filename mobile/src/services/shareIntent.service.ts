import type { ShareIntent } from "expo-share-intent";

export interface SharedReelInput {
  url: string;
  caption?: string;
}

const INSTAGRAM_URL_REGEX =
  /https?:\/\/(?:www\.|m\.)?(?:instagram\.com|instagr\.am)\/[^\s]+/i;
const ANY_URL_REGEX = /https?:\/\/[^\s]+/i;

function cleanExtractedUrl(raw: string): string {
  return raw.trim().replace(/[),."']+$/, "");
}

/**
 * Extracts an Instagram Reel URL (and optional caption hint) from an incoming
 * Android/iOS Share Intent payload.
 */
export function extractSharedReelInput(
  shareIntent: ShareIntent | null | undefined,
): SharedReelInput | null {
  if (!shareIntent) return null;

  const candidates = [shareIntent.webUrl, shareIntent.text].filter(
    (value): value is string =>
      typeof value === "string" && value.trim().length > 0,
  );

  if (candidates.length === 0) {
    return null;
  }

  let extractedUrl: string | null = null;

  for (const candidate of candidates) {
    const igMatch = candidate.match(INSTAGRAM_URL_REGEX);
    if (igMatch) {
      extractedUrl = cleanExtractedUrl(igMatch[0]);
      break;
    }
  }

  if (!extractedUrl) {
    for (const candidate of candidates) {
      const genericMatch = candidate.match(ANY_URL_REGEX);
      if (genericMatch) {
        extractedUrl = cleanExtractedUrl(genericMatch[0]);
        break;
      }
    }
  }

  if (!extractedUrl) {
    extractedUrl = candidates[0].trim();
  }

  const metaTitle = shareIntent.meta?.title?.trim();
  const caption =
    metaTitle && metaTitle.toLowerCase() !== "instagram"
      ? metaTitle
      : undefined;

  return caption ? { url: extractedUrl, caption } : { url: extractedUrl };
}
