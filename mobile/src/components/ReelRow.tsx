import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  colors,
  radii,
  spacing,
  statusBadgeStyles,
  touchTarget,
  typography,
} from "../theme/tokens";
import { extractReelShortcode, type ReelRecord } from "../types/reel.types";
import { ReelTile } from "./ReelTile";

interface ReelRowProps {
  reel: ReelRecord;
  categoryLabel?: string;
  onPress: (reel: ReelRecord) => void;
}

function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

/**
 * YouTube Music-inspired compact media row for scanned Reels lists.
 * Memoized for smooth 60fps FlatList scrolling.
 */
export const ReelRow = React.memo(function ReelRow({
  reel,
  categoryLabel,
  onPress,
}: ReelRowProps) {
  const displayTitle =
    reel.caption?.trim() ||
    `Instagram Reel · ${extractReelShortcode(reel.normalizedUrl)}`;
  const resolvedCategory = categoryLabel ?? reel.categories?.[0]?.name;
  const badge = statusBadgeStyles[reel.status];
  const savedDate = formatShortDate(reel.savedAt);
  const subtitle = resolvedCategory
    ? `${resolvedCategory} · ${savedDate}`
    : `Saved ${savedDate}`;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.row,
        pressed && styles.rowPressed,
      ]}
      onPress={() => onPress(reel)}
      accessibilityRole="button"
      accessibilityLabel={displayTitle}
    >
      <ReelTile
        thumbnailUrl={reel.thumbnailUrl}
        categoryName={resolvedCategory}
        size={56}
      />

      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={2}>
          {displayTitle}
        </Text>
        <View style={styles.metaLine}>
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
          <View style={[styles.statusPill, { backgroundColor: badge.bg }]}>
            <Text style={[styles.statusText, { color: badge.text }]}>
              {badge.label}
            </Text>
          </View>
        </View>
      </View>

      <Ionicons
        name="chevron-forward"
        size={18}
        color={colors.textMuted}
      />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: touchTarget.minSize + 24,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.md,
    backgroundColor: "transparent",
  },
  rowPressed: {
    backgroundColor: colors.bgElevated,
  },
  content: {
    flex: 1,
    gap: spacing.xs,
  },
  title: {
    ...typography.title,
    color: colors.textPrimary,
  },
  metaLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  subtitle: {
    ...typography.label,
    color: colors.textSecondary,
    flexShrink: 1,
  },
  statusPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  statusText: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "600",
  },
});
