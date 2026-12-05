export const colors = {
  // OLED Dark Surfaces (YouTube Music-inspired)
  bgCanvas: "#030303",
  bgElevated: "#141414",
  bgSurface: "#1E1E1E",
  bgSurfacePressed: "#2A2A2A",
  borderSubtle: "#282828",

  // Typography & Ink
  textPrimary: "#FFFFFF",
  textSecondary: "#AAAAAA",
  textMuted: "#717171",

  // Accent & Selection (change accentPrimary here to experiment!)
  accentPrimary: "#FF2E54",
  accentSoft: "rgba(255, 46, 84, 0.16)",
  pillSelectedBg: "#FFFFFF",
  pillSelectedText: "#030303",

  // Semantic Status
  errorBg: "rgba(239, 68, 68, 0.16)",
  errorText: "#F87171",
  successBg: "rgba(34, 197, 94, 0.16)",
  successText: "#4ADE80",
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radii = {
  sm: 8,
  tile: 10,
  card: 14,
  pill: 999,
} as const;

/**
 * Minimum Android touch target size per Material Design 3 guidelines.
 */
export const touchTarget = {
  minSize: 48,
} as const;

export const typography = {
  display: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: "700" as const,
  },
  headline: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: "600" as const,
  },
  title: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "500" as const,
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "400" as const,
  },
  label: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "500" as const,
  },
} as const;

export type ReelStatusKey = "TO_WATCH" | "WATCHED" | "COMPLETED" | "ARCHIVED";

export const statusBadgeStyles: Record<
  ReelStatusKey,
  { label: string; bg: string; text: string }
> = {
  TO_WATCH: {
    label: "To Watch",
    bg: "rgba(255, 46, 84, 0.16)",
    text: "#FF5C7A",
  },
  WATCHED: {
    label: "Watched",
    bg: "rgba(59, 130, 246, 0.16)",
    text: "#60A5FA",
  },
  COMPLETED: {
    label: "Completed",
    bg: "rgba(34, 197, 94, 0.16)",
    text: "#4ADE80",
  },
  ARCHIVED: {
    label: "Archived",
    bg: "rgba(148, 163, 184, 0.14)",
    text: "#94A3B8",
  },
};

const defaultCategoryTiles: Record<string, { bg: string; accent: string }> = {
  technology: { bg: "#1E2A78", accent: "#60A5FA" },
  food: { bg: "#7C2D12", accent: "#FB923C" },
  fitness: { bg: "#064E3B", accent: "#34D399" },
  education: { bg: "#78350F", accent: "#FBBF24" },
  travel: { bg: "#0C4A6E", accent: "#38BDF8" },
  entertainment: { bg: "#581C87", accent: "#C084FC" },
  shopping: { bg: "#831843", accent: "#F472B6" },
  others: { bg: "#1F2937", accent: "#9CA3AF" },
};

const fallbackPalette: Array<{ bg: string; accent: string }> = [
  { bg: "#1E2A78", accent: "#60A5FA" },
  { bg: "#064E3B", accent: "#34D399" },
  { bg: "#581C87", accent: "#C084FC" },
  { bg: "#7C2D12", accent: "#FB923C" },
  { bg: "#0C4A6E", accent: "#38BDF8" },
  { bg: "#831843", accent: "#F472B6" },
];

/**
 * Returns a consistent background/accent pair for a Reel's square tile
 * when thumbnailUrl is missing. Maps known categories or hashes custom names.
 */
export function getCategoryTileStyle(categoryName?: string): {
  bg: string;
  accent: string;
} {
  if (!categoryName) {
    return defaultCategoryTiles.others!;
  }

  const normalized = categoryName.trim().toLowerCase();
  const known = defaultCategoryTiles[normalized];
  if (known) {
    return known;
  }

  let hash = 0;
  for (let i = 0; i < normalized.length; i += 1) {
    hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
  }

  return fallbackPalette[hash % fallbackPalette.length]!;
}
