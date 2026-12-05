import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AmbientHeaderGlow } from "../components/AmbientHeaderGlow";
import { ReelRow } from "../components/ReelRow";
import { SaveReelModal } from "../components/SaveReelModal";
import {
  fetchCategories,
  fetchReels,
} from "../features/reels/reels.service";
import type { RootStackParamList } from "../navigation/types";
import { ApiError } from "../services/apiClient";
import { colors, radii, spacing, touchTarget, typography } from "../theme/tokens";
import type {
  CategoryRecord,
  ReelRecord,
  ReelStatus,
} from "../types/reel.types";

type ActiveFilter =
  | { kind: "ALL"; label: string }
  | { kind: "STATUS"; status: ReelStatus; label: string }
  | { kind: "CATEGORY"; categoryId: string; label: string };

const STATUS_FILTERS: ActiveFilter[] = [
  { kind: "ALL", label: "All" },
  { kind: "STATUS", status: "TO_WATCH", label: "To Watch" },
  { kind: "STATUS", status: "WATCHED", label: "Watched" },
  { kind: "STATUS", status: "COMPLETED", label: "Completed" },
  { kind: "STATUS", status: "ARCHIVED", label: "Archived" },
];

export function LibraryScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [reels, setReels] = useState<ReelRecord[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>(
    STATUS_FILTERS[0]!,
  );
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [totalItems, setTotalItems] = useState(0);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [saveModalVisible, setSaveModalVisible] = useState(false);

  const loadCategories = useCallback(async () => {
    try {
      const list = await fetchCategories();
      setCategories(list);
    } catch {
      // Categories chips are supplementary; don't block library rendering
    }
  }, []);

  const loadReels = useCallback(
    async (
      targetPage: number,
      mode: "initial" | "refresh" | "more",
      filter: ActiveFilter,
    ) => {
      if (mode === "initial") setLoading(true);
      if (mode === "refresh") setRefreshing(true);
      if (mode === "more") setLoadingMore(true);
      setErrorMessage(null);

      try {
        const result = await fetchReels({
          page: targetPage,
          limit: 20,
          status: filter.kind === "STATUS" ? filter.status : undefined,
          categoryId:
            filter.kind === "CATEGORY" ? filter.categoryId : undefined,
        });

        setPage(result.pagination.page);
        setHasNextPage(result.pagination.hasNextPage);
        setTotalItems(result.pagination.totalItems);
        setReels((prev) =>
          targetPage === 1 ? result.items : [...prev, ...result.items],
        );
      } catch (error) {
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : "Could not load your Reels. Pull down or tap Retry.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [],
  );

  useFocusEffect(
    useCallback(() => {
      void loadCategories();
      void loadReels(1, "initial", activeFilter);
    }, [activeFilter, loadCategories, loadReels]),
  );

  const handleOpenReel = useCallback(
    (reel: ReelRecord) => {
      navigation.navigate("ReelDetail", {
        reelId: reel.id,
        initialReel: reel,
      });
    },
    [navigation],
  );

  const renderReelItem = useCallback(
    ({ item }: { item: ReelRecord }) => (
      <ReelRow
        reel={item}
        categoryLabel={
          activeFilter.kind === "CATEGORY" ? activeFilter.label : undefined
        }
        onPress={handleOpenReel}
      />
    ),
    [activeFilter, handleOpenReel],
  );

  const handleReelSaved = useCallback(
    (savedReel: ReelRecord) => {
      void loadCategories();

      if (activeFilter.kind !== "ALL" && activeFilter.kind !== "STATUS") {
        void loadReels(1, "refresh", activeFilter);
        return;
      }

      setReels((prev) => {
        const withoutDup = prev.filter((r) => r.id !== savedReel.id);
        return [savedReel, ...withoutDup];
      });
      setTotalItems((prev) => prev + 1);
    },
    [activeFilter, loadCategories, loadReels],
  );

  const allChips: ActiveFilter[] = [
    ...STATUS_FILTERS,
    ...categories.map((cat) => ({
      kind: "CATEGORY" as const,
      categoryId: cat.id,
      label: cat.name,
    })),
  ];

  function isChipSelected(chip: ActiveFilter): boolean {
    if (chip.kind !== activeFilter.kind) return false;
    if (chip.kind === "ALL") return true;
    if (chip.kind === "STATUS" && activeFilter.kind === "STATUS") {
      return chip.status === activeFilter.status;
    }
    if (chip.kind === "CATEGORY" && activeFilter.kind === "CATEGORY") {
      return chip.categoryId === activeFilter.categoryId;
    }
    return false;
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <AmbientHeaderGlow />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Library</Text>
        <Text style={styles.headerCount}>
          {totalItems} {totalItems === 1 ? "Reel" : "Reels"}
        </Text>
      </View>

      <View style={styles.chipsContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}
        >
          {allChips.map((chip) => {
            const selected = isChipSelected(chip);
            const key =
              chip.kind === "ALL"
                ? "all"
                : chip.kind === "STATUS"
                  ? `status-${chip.status}`
                  : `cat-${chip.categoryId}`;

            return (
              <Pressable
                key={key}
                style={[styles.chip, selected && styles.chipSelected]}
                hitSlop={{ top: 4, bottom: 4 }}
                onPress={() => setActiveFilter(chip)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
              >
                <Text
                  style={[
                    styles.chipText,
                    selected && styles.chipTextSelected,
                  ]}
                >
                  {chip.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.accentPrimary} />
        </View>
      ) : errorMessage !== null && reels.length === 0 ? (
        <View style={styles.centered}>
          <Ionicons
            name="cloud-offline-outline"
            size={36}
            color={colors.textMuted}
          />
          <Text style={styles.emptyTitle}>Something went wrong</Text>
          <Text style={styles.emptySubtitle}>{errorMessage}</Text>
          <Pressable
            style={styles.retryButton}
            onPress={() => void loadReels(1, "initial", activeFilter)}
            accessibilityRole="button"
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={reels}
          keyExtractor={(item) => item.id}
          renderItem={renderReelItem}
          contentContainerStyle={
            reels.length === 0 ? styles.emptyContainer : styles.listContent
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                void loadCategories();
                void loadReels(1, "refresh", activeFilter);
              }}
              tintColor={colors.accentPrimary}
              colors={[colors.accentPrimary]}
              progressBackgroundColor={colors.bgElevated}
            />
          }
          onEndReached={() => {
            if (hasNextPage && !loadingMore) {
              void loadReels(page + 1, "more", activeFilter);
            }
          }}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator
                style={styles.footerLoader}
                color={colors.accentPrimary}
              />
            ) : undefined
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons
                name="film-outline"
                size={42}
                color={colors.textMuted}
              />
              <Text style={styles.emptyTitle}>No Reels here yet</Text>
              <Text style={styles.emptySubtitle}>
                Tap the + button below to paste and save an Instagram Reel link.
              </Text>
            </View>
          }
        />
      )}

      <Pressable
        style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
        onPress={() => setSaveModalVisible(true)}
        accessibilityLabel="Save a new Reel"
        accessibilityRole="button"
      >
        <Ionicons name="add" size={28} color={colors.textPrimary} />
      </Pressable>

      <SaveReelModal
        visible={saveModalVisible}
        onClose={() => setSaveModalVisible(false)}
        onSaved={handleReelSaved}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgCanvas,
  },
  header: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  headerTitle: {
    ...typography.display,
    color: colors.textPrimary,
  },
  headerCount: {
    ...typography.label,
    color: colors.textSecondary,
  },
  chipsContainer: {
    paddingVertical: spacing.sm,
  },
  chipsScroll: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  chip: {
    minHeight: 40,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radii.sm,
    backgroundColor: "rgba(255, 255, 255, 0.09)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    justifyContent: "center",
    alignItems: "center",
  },
  chipSelected: {
    backgroundColor: colors.pillSelectedBg,
    borderColor: colors.pillSelectedBg,
  },
  chipText: {
    ...typography.label,
    color: colors.textPrimary,
  },
  chipTextSelected: {
    ...typography.label,
    color: colors.pillSelectedText,
    fontWeight: "700",
  },
  listContent: {
    paddingBottom: 96,
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
  },
  emptyState: {
    alignItems: "center",
    gap: spacing.sm,
  },
  emptyTitle: {
    ...typography.headline,
    color: colors.textPrimary,
    marginTop: spacing.sm,
  },
  emptySubtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: "center",
  },
  retryButton: {
    minHeight: touchTarget.minSize,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.pill,
    backgroundColor: colors.bgSurface,
    justifyContent: "center",
    alignItems: "center",
    marginTop: spacing.md,
  },
  retryButtonText: {
    ...typography.title,
    color: colors.textPrimary,
  },
  footerLoader: {
    paddingVertical: spacing.lg,
  },
  fab: {
    position: "absolute",
    right: spacing.lg,
    bottom: spacing.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.accentPrimary,
    justifyContent: "center",
    alignItems: "center",
    elevation: 6,
  },
  fabPressed: {
    opacity: 0.85,
  },
});
