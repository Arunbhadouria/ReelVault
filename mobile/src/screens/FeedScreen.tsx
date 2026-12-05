import { Ionicons } from "@expo/vector-icons";
import {
  useFocusEffect,
  useIsFocused,
  useNavigation,
} from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AmbientHeaderGlow } from "../components/AmbientHeaderGlow";
import { FeedReelCard } from "../components/FeedReelCard";
import {
  fetchRediscoveryFeed,
  recordRediscoveryInteraction,
  type RediscoveryFeedItem,
} from "../features/rediscovery/rediscovery.service";
import type { RootStackParamList } from "../navigation/types";
import { ApiError } from "../services/apiClient";
import { colors, radii, spacing, touchTarget, typography } from "../theme/tokens";
import type { ReelRecord } from "../types/reel.types";

interface FeedEntry extends RediscoveryFeedItem {
  feedKey: string;
}

const FEED_PAGE_SIZE = 15;

export function FeedScreen() {
  const stackNav =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const isTabFocused = useIsFocused();
  const insets = useSafeAreaInsets();

  const [entries, setEntries] = useState<FeedEntry[]>([]);
  const [basePool, setBasePool] = useState<RediscoveryFeedItem[]>([]);
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [cycleCount, setCycleCount] = useState(0);

  const [activeIndex, setActiveIndex] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadFeedPage = useCallback(async (targetPage: number) => {
    if (targetPage === 1) {
      setLoading(true);
    } else {
      setLoadingMore(true);
    }
    setErrorMessage(null);

    try {
      const feed = await fetchRediscoveryFeed({
        limit: FEED_PAGE_SIZE,
        page: targetPage,
        mode: "infinite",
      });

      const tagged: FeedEntry[] = feed.reels.map((item) => ({
        ...item,
        feedKey: `${item.reel.id}-p${targetPage}-c0`,
      }));

      setPage(targetPage);
      setHasNextPage(feed.pagination?.hasNextPage ?? false);

      if (targetPage === 1) {
        setEntries(tagged);
        setBasePool(feed.reels);
        setCycleCount(1);
        setActiveIndex(0);
      } else {
        setEntries((prev) => [...prev, ...tagged]);
        setBasePool((prev) => [...prev, ...feed.reels]);
      }
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Could not load Rediscovery Feed.",
      );
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadFeedPage(1);
    }, [loadFeedPage]),
  );

  const handleEndReached = useCallback(() => {
    if (loading || loadingMore) return;

    if (hasNextPage) {
      void loadFeedPage(page + 1);
      return;
    }

    // Once all pages are exhausted, loop priority-ordered Reels so scrolling stays infinite
    if (basePool.length >= 2) {
      const nextCycle = cycleCount + 1;
      const looped: FeedEntry[] = basePool.map((item) => ({
        ...item,
        feedKey: `${item.reel.id}-loop-${nextCycle}`,
      }));
      setCycleCount(nextCycle);
      setEntries((prev) => [...prev, ...looped]);
    }
  }, [basePool, cycleCount, hasNextPage, loadFeedPage, loading, loadingMore, page]);

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 60,
  }).current;

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: Array<{ index?: number | null }> }) => {
      const firstVisible = viewableItems[0];
      if (firstVisible && typeof firstVisible.index === "number") {
        setActiveIndex(firstVisible.index);
      }
    },
  ).current;

  const handleComplete = useCallback((reelId: string) => {
    setEntries((prev) => prev.filter((item) => item.reel.id !== reelId));
    void recordRediscoveryInteraction(reelId, "COMPLETED").catch(() => {});
  }, []);

  const handleDismiss = useCallback((reelId: string) => {
    setEntries((prev) => prev.filter((item) => item.reel.id !== reelId));
    void recordRediscoveryInteraction(reelId, "DISMISSED").catch(() => {});
  }, []);

  const handleOpenDetails = useCallback(
    (reel: ReelRecord) => {
      stackNav.navigate("ReelDetail", {
        reelId: reel.id,
        initialReel: reel,
      });
    },
    [stackNav],
  );

  const handleOpenInstagram = useCallback((reel: ReelRecord) => {
    void recordRediscoveryInteraction(reel.id, "OPENED").catch(() => {});
    void Linking.openURL(reel.normalizedUrl || reel.url);
  }, []);

  const renderItem = useCallback(
    ({ item, index }: { item: FeedEntry; index: number }) => (
      <FeedReelCard
        item={item}
        height={viewportHeight}
        isActive={isTabFocused && index === activeIndex}
        onComplete={handleComplete}
        onDismiss={handleDismiss}
        onOpenDetails={handleOpenDetails}
        onOpenInstagram={handleOpenInstagram}
      />
    ),
    [
      activeIndex,
      handleComplete,
      handleDismiss,
      handleOpenDetails,
      handleOpenInstagram,
      isTabFocused,
      viewportHeight,
    ],
  );

  return (
    <View
      style={styles.container}
      onLayout={(e) => {
        const measured = Math.round(e.nativeEvent.layout.height);
        if (measured > 0 && measured !== viewportHeight) {
          setViewportHeight(measured);
        }
      }}
    >
      {loading && entries.length === 0 ? (
        <View style={styles.centered}>
          <AmbientHeaderGlow />
          <ActivityIndicator size="large" color={colors.accentPrimary} />
        </View>
      ) : errorMessage !== null && entries.length === 0 ? (
        <View style={styles.centered}>
          <AmbientHeaderGlow />
          <Ionicons
            name="cloud-offline-outline"
            size={40}
            color={colors.textMuted}
          />
          <Text style={styles.emptyTitle}>Could not load Feed</Text>
          <Text style={styles.emptySubtitle}>{errorMessage}</Text>
          <Pressable
            style={styles.reloadButton}
            onPress={() => void loadFeedPage(1)}
            accessibilityRole="button"
          >
            <Text style={styles.reloadText}>Retry</Text>
          </Pressable>
        </View>
      ) : entries.length === 0 ? (
        <View style={styles.centered}>
          <AmbientHeaderGlow />
          <Ionicons
            name="film-outline"
            size={44}
            color={colors.textMuted}
          />
          <Text style={styles.emptyTitle}>No Reels to show yet</Text>
          <Text style={styles.emptySubtitle}>
            Save your first Reel in Library and it will appear right here.
          </Text>
          <Pressable
            style={styles.reloadButton}
            onPress={() => void loadFeedPage(1)}
            accessibilityRole="button"
          >
            <Text style={styles.reloadText}>Refresh Feed</Text>
          </Pressable>
        </View>
      ) : viewportHeight > 0 ? (
        <FlatList
          data={entries}
          keyExtractor={(item) => item.feedKey}
          renderItem={renderItem}
          pagingEnabled
          snapToInterval={viewportHeight}
          snapToAlignment="start"
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          windowSize={3}
          onEndReached={handleEndReached}
          onEndReachedThreshold={0.5}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          getItemLayout={(_, index) => ({
            length: viewportHeight,
            offset: viewportHeight * index,
            index,
          })}
        />
      ) : null}

      {entries.length > 0 && (
        <View
          style={[styles.topOverlay, { top: insets.top + spacing.sm }]}
          pointerEvents="box-none"
        >
          <Pressable
            style={styles.refreshIconBtn}
            onPress={() => void loadFeedPage(1)}
            accessibilityLabel="Refresh feed"
            accessibilityRole="button"
          >
            <Ionicons name="refresh" size={20} color={colors.textPrimary} />
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgCanvas,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
  },
  emptyTitle: {
    ...typography.headline,
    color: colors.textPrimary,
    marginTop: spacing.xs,
  },
  emptySubtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: "center",
  },
  reloadButton: {
    minHeight: touchTarget.minSize,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.pill,
    backgroundColor: colors.accentPrimary,
    justifyContent: "center",
    alignItems: "center",
    marginTop: spacing.md,
  },
  reloadText: {
    ...typography.title,
    color: colors.textPrimary,
    fontWeight: "600",
  },
  topOverlay: {
    position: "absolute",
    right: spacing.md,
    alignItems: "flex-end",
  },
  refreshIconBtn: {
    width: touchTarget.minSize,
    height: touchTarget.minSize,
    borderRadius: 24,
    backgroundColor: "rgba(3, 3, 3, 0.72)",
    justifyContent: "center",
    alignItems: "center",
  },
});
