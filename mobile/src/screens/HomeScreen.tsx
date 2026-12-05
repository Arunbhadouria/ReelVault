import { Ionicons } from "@expo/vector-icons";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import {
  useFocusEffect,
  useNavigation,
} from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AmbientHeaderGlow } from "../components/AmbientHeaderGlow";
import { ReelRow } from "../components/ReelRow";
import { ReelTile } from "../components/ReelTile";
import { SaveReelModal } from "../components/SaveReelModal";
import {
  fetchRediscoveryFeed,
  type RediscoveryFeedItem,
} from "../features/rediscovery/rediscovery.service";
import { fetchReels } from "../features/reels/reels.service";
import type {
  MainTabParamList,
  RootStackParamList,
} from "../navigation/types";
import { ApiError } from "../services/apiClient";
import { colors, radii, spacing, touchTarget, typography } from "../theme/tokens";
import {
  extractReelShortcode,
  type ReelRecord,
} from "../types/reel.types";

export function HomeScreen() {
  const stackNav =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const tabNav = useNavigation<BottomTabNavigationProp<MainTabParamList>>();
  const { width: windowWidth } = useWindowDimensions();

  const [watchAgainItems, setWatchAgainItems] = useState<RediscoveryFeedItem[]>(
    [],
  );
  const [recentReels, setRecentReels] = useState<ReelRecord[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [saveModalVisible, setSaveModalVisible] = useState(false);

  const gridTileSize = useMemo(
    () => Math.floor((windowWidth - spacing.lg * 2 - spacing.md * 2) / 3),
    [windowWidth],
  );

  const loadHomeData = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else if (recentReels.length === 0) setLoading(true);
      setErrorMessage(null);

      try {
        // Use mode: "infinite" so Watch Again always populates up to 6 (at least 4 when >=4 exist),
        // ordered from highest rediscovery priority to lowest (including watched/completed backfill).
        const [feed, recent] = await Promise.all([
          fetchRediscoveryFeed({ limit: 6, mode: "infinite" }),
          fetchReels({ page: 1, limit: 12 }),
        ]);

        setWatchAgainItems(feed.reels);
        setRecentReels(recent.items);
      } catch (error) {
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : "Could not load Home feed. Pull down to retry.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [recentReels.length],
  );

  useFocusEffect(
    useCallback(() => {
      void loadHomeData(false);
    }, [loadHomeData]),
  );

  const handleOpenReelDetail = useCallback(
    (reel: ReelRecord) => {
      stackNav.navigate("ReelDetail", {
        reelId: reel.id,
        initialReel: reel,
      });
    },
    [stackNav],
  );

  const renderRecentRow = useCallback(
    ({ item }: { item: ReelRecord }) => (
      <ReelRow reel={item} onPress={handleOpenReelDetail} />
    ),
    [handleOpenReelDetail],
  );

  const listHeader = (
    <View style={styles.headerBlock}>
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <View style={styles.brandBadge}>
            <Ionicons name="play" size={14} color={colors.textPrimary} />
          </View>
          <Text style={styles.brandText}>ReelVault</Text>
        </View>

        <Pressable
          style={styles.quickAddButton}
          onPress={() => setSaveModalVisible(true)}
          accessibilityLabel="Save a Reel"
          accessibilityRole="button"
        >
          <Ionicons name="add" size={26} color={colors.textPrimary} />
        </Pressable>
      </View>

      {errorMessage !== null && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      )}

      <View style={styles.watchAgainSection}>
        <Text style={styles.sectionHeading}>Watch again</Text>

        {watchAgainItems.length === 0 ? (
          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>No Reels to watch yet</Text>
            <Text style={styles.infoSubtitle}>
              Save Reels in Library and your priority picks will appear here.
            </Text>
          </View>
        ) : (
          <View style={styles.grid}>
            {watchAgainItems.slice(0, 6).map((item) => {
              const title =
                item.reel.caption?.trim() ||
                `Reel · ${extractReelShortcode(item.reel.normalizedUrl)}`;

              return (
                <Pressable
                  key={item.reel.id}
                  style={({ pressed }) => [
                    styles.gridItem,
                    { width: gridTileSize },
                    pressed && styles.gridItemPressed,
                  ]}
                  onPress={() => handleOpenReelDetail(item.reel)}
                  accessibilityRole="button"
                  accessibilityLabel={title}
                >
                  <ReelTile
                    thumbnailUrl={item.reel.thumbnailUrl}
                    categoryName={item.reel.categories?.[0]?.name}
                    size={gridTileSize}
                    borderRadius={radii.sm}
                    showPlayBadge
                  />
                  <Text style={styles.gridTitle} numberOfLines={2}>
                    {title}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

      <View style={styles.recentHeaderRow}>
        <Text style={styles.sectionHeading}>Recently saved</Text>
        <Pressable
          style={styles.morePill}
          hitSlop={{ top: 7, bottom: 7, left: 8, right: 8 }}
          onPress={() => tabNav.navigate("Library")}
          accessibilityRole="button"
        >
          <Text style={styles.morePillText}>More</Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <AmbientHeaderGlow />
      {loading && recentReels.length === 0 ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.accentPrimary} />
        </View>
      ) : (
        <FlatList
          data={recentReels}
          keyExtractor={(item) => item.id}
          renderItem={renderRecentRow}
          ListHeaderComponent={listHeader}
          contentContainerStyle={styles.mainList}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadHomeData(true)}
              tintColor={colors.accentPrimary}
              colors={[colors.accentPrimary]}
              progressBackgroundColor={colors.bgElevated}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.infoTitle}>Your vault is empty</Text>
              <Text style={styles.infoSubtitle}>
                Tap + at the top right to save your first Instagram Reel.
              </Text>
            </View>
          }
        />
      )}

      <SaveReelModal
        visible={saveModalVisible}
        onClose={() => setSaveModalVisible(false)}
        onSaved={() => void loadHomeData(true)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgCanvas,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  mainList: {
    paddingBottom: spacing.xl,
  },
  headerBlock: {
    position: "relative",
    paddingBottom: spacing.sm,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  brandBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.accentPrimary,
    justifyContent: "center",
    alignItems: "center",
  },
  brandText: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "700",
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  quickAddButton: {
    minWidth: touchTarget.minSize,
    minHeight: touchTarget.minSize,
    justifyContent: "center",
    alignItems: "center",
  },
  errorBanner: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    backgroundColor: colors.errorBg,
    borderRadius: radii.sm,
    padding: spacing.md,
  },
  errorText: {
    ...typography.body,
    color: colors.errorText,
  },
  watchAgainSection: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  sectionHeading: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
  },
  gridItem: {
    gap: 6,
  },
  gridItemPressed: {
    opacity: 0.78,
  },
  gridTitle: {
    ...typography.label,
    color: colors.textPrimary,
    fontWeight: "500",
  },
  recentHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xs,
  },
  morePill: {
    minHeight: 34,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    justifyContent: "center",
    alignItems: "center",
  },
  morePillText: {
    ...typography.label,
    color: colors.textPrimary,
  },
  infoCard: {
    backgroundColor: colors.bgElevated,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  infoTitle: {
    ...typography.title,
    color: colors.textPrimary,
  },
  infoSubtitle: {
    ...typography.body,
    color: colors.textSecondary,
  },
  emptyBox: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    gap: spacing.xs,
  },
});
