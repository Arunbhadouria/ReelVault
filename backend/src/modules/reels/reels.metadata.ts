const PREVIEW_TIMEOUT_MS = 2500;

export interface ReelPreviewMetadata {
  thumbnailUrl: string | null;
  caption: string | null;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function extractMetaContent(html: string, propertyName: string): string | null {
  const escaped = propertyName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(
      `<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["']`,
      "i",
    ),
    new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["']`,
      "i",
    ),
  ];

  for (const regex of patterns) {
    const match = html.match(regex);
    if (match?.[1]) {
      return decodeHtmlEntities(match[1].trim());
    }
  }

  return null;
}

function extractEmbedImage(html: string): string | null {
  const match = html.match(
    /<img[^>]+class=["'][^"']*EmbeddedMediaImage[^"']*["'][^>]+src=["']([^"']+)["']/i,
  );
  if (match?.[1]) {
    return decodeHtmlEntities(match[1].trim());
  }
  return null;
}

function cleanCaptionCandidate(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (
    !trimmed ||
    /^instagram$/i.test(trimmed) ||
    /^login\s*[•·-]\s*instagram$/i.test(trimmed)
  ) {
    return null;
  }
  return trimmed.slice(0, 5000);
}

async function fetchHtml(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9",
      },
      signal: AbortSignal.timeout(PREVIEW_TIMEOUT_MS),
    });

    if (!response.ok) {
      return null;
    }

    return await response.text();
  } catch {
    return null;
  }
}

/**
 * Best-effort OpenGraph & embed preview fetcher for public Instagram Reels.
 * Always fails open (returns nulls within 2.5s) so saving a Reel never breaks
 * if Instagram blocks or times out.
 */
export async function fetchInstagramPreviewMetadata(
  normalizedUrl: string,
): Promise<ReelPreviewMetadata> {
  const baseUrl = normalizedUrl.endsWith("/")
    ? normalizedUrl
    : `${normalizedUrl}/`;

  // Try public embed endpoint first (usually lighter and carries EmbeddedMediaImage),
  // then fall back to main canonical page for og:image / og:description.
  const candidates = [`${baseUrl}embed/captioned/`, baseUrl];

  let thumbnailUrl: string | null = null;
  let caption: string | null = null;

  for (const targetUrl of candidates) {
    const html = await fetchHtml(targetUrl);
    if (!html) continue;

    if (!thumbnailUrl) {
      const ogImage =
        extractMetaContent(html, "og:image") ?? extractEmbedImage(html);
      if (ogImage && ogImage.startsWith("https://")) {
        thumbnailUrl = ogImage;
      }
    }

    if (!caption) {
      caption =
        cleanCaptionCandidate(extractMetaContent(html, "og:description")) ??
        cleanCaptionCandidate(extractMetaContent(html, "og:title"));
    }

    if (thumbnailUrl && caption) {
      break;
    }
  }

  return { thumbnailUrl, caption };
}
