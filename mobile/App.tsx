import { StatusBar } from "expo-status-bar";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  colors,
  getCategoryTileStyle,
  radii,
  spacing,
  touchTarget,
  typography,
} from "./src/theme/tokens";

export default function App() {
  const sampleTile = getCategoryTileStyle("Technology");

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />

      <View style={styles.header}>
        <Text style={styles.brandTitle}>ReelVault</Text>
        <Text style={styles.subtitle}>
          Dark theme &amp; tokens ready for Step 3
        </Text>
      </View>

      <View style={styles.chipRow}>
        <View style={[styles.chip, styles.chipSelected]}>
          <Text style={styles.chipTextSelected}>All</Text>
        </View>
        <View style={styles.chip}>
          <Text style={styles.chipText}>To Watch</Text>
        </View>
        <View style={styles.chip}>
          <Text style={styles.chipText}>Tech</Text>
        </View>
      </View>

      <View style={styles.sampleRow}>
        <View style={[styles.tile, { backgroundColor: sampleTile.bg }]}>
          <View
            style={[styles.tileDot, { backgroundColor: sampleTile.accent }]}
          />
        </View>
        <View style={styles.rowText}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            YouTube Music Dark Theme Preview
          </Text>
          <Text style={styles.rowMeta}>Technology · Saved today</Text>
        </View>
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.primaryButton,
          pressed && styles.primaryButtonPressed,
        ]}
      >
        <Text style={styles.primaryButtonText}>Save a Reel</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bgCanvas,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xxl * 2,
  },
  header: {
    marginBottom: spacing.xl,
  },
  brandTitle: {
    ...typography.display,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  chipRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  chip: {
    minHeight: touchTarget.minSize,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    backgroundColor: colors.bgSurface,
    justifyContent: "center",
    alignItems: "center",
  },
  chipSelected: {
    backgroundColor: colors.pillSelectedBg,
  },
  chipText: {
    ...typography.label,
    color: colors.textPrimary,
  },
  chipTextSelected: {
    ...typography.label,
    color: colors.pillSelectedText,
    fontWeight: "600",
  },
  sampleRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.bgElevated,
    borderRadius: radii.card,
    padding: spacing.md,
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  tile: {
    width: 56,
    height: 56,
    borderRadius: radii.tile,
    justifyContent: "center",
    alignItems: "center",
  },
  tileDot: {
    width: 14,
    height: 14,
    borderRadius: radii.pill,
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    ...typography.title,
    color: colors.textPrimary,
  },
  rowMeta: {
    ...typography.label,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  primaryButton: {
    minHeight: touchTarget.minSize,
    backgroundColor: colors.accentPrimary,
    borderRadius: radii.pill,
    justifyContent: "center",
    alignItems: "center",
  },
  primaryButtonPressed: {
    opacity: 0.85,
  },
  primaryButtonText: {
    ...typography.title,
    color: colors.textPrimary,
    fontWeight: "600",
  },
});
