import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AmbientHeaderGlow } from "../components/AmbientHeaderGlow";
import {
  createCollection,
  fetchCollections,
} from "../features/collections/collections.service";
import type { RootStackParamList } from "../navigation/types";
import { ApiError } from "../services/apiClient";
import { colors, radii, spacing, touchTarget, typography } from "../theme/tokens";
import type { CollectionRecord } from "../types/reel.types";

export function CollectionsScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [collections, setCollections] = useState<CollectionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [modalVisible, setModalVisible] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const loadCollections = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setErrorMessage(null);

    try {
      const list = await fetchCollections();
      setCollections(list);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Could not load collections.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadCollections(false);
    }, [loadCollections]),
  );

  async function handleCreateCollection() {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setModalError("Collection name is required.");
      return;
    }

    setModalError(null);
    setCreating(true);

    try {
      const trimmedDesc = description.trim();
      const created = await createCollection(
        trimmedDesc ? { name: trimmedName, description: trimmedDesc } : { name: trimmedName },
      );
      setCollections((prev) => [created, ...prev]);
      setName("");
      setDescription("");
      setModalVisible(false);
    } catch (error) {
      setModalError(
        error instanceof ApiError
          ? error.message
          : "Could not create collection.",
      );
    } finally {
      setCreating(false);
    }
  }

  const renderItem = useCallback(
    ({ item }: { item: CollectionRecord }) => {
      const count = item.reelsCount ?? 0;

      return (
        <Pressable
          style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
          onPress={() =>
            navigation.navigate("CollectionDetail", { collection: item })
          }
          accessibilityRole="button"
        >
          <View style={styles.iconBox}>
            <Ionicons
              name="folder-open"
              size={24}
              color={colors.accentPrimary}
            />
          </View>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {item.name}
          </Text>
          <Text style={styles.cardCount}>
            {count} {count === 1 ? "Reel" : "Reels"}
          </Text>
        </Pressable>
      );
    },
    [navigation],
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <AmbientHeaderGlow />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Collections</Text>
        <Text style={styles.headerCount}>{collections.length}</Text>
      </View>

      {errorMessage !== null && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      )}

      {loading && collections.length === 0 ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.accentPrimary} />
        </View>
      ) : (
        <FlatList
          data={collections}
          numColumns={2}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          columnWrapperStyle={styles.columnWrapper}
          contentContainerStyle={
            collections.length === 0 ? styles.emptyContainer : styles.gridContent
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadCollections(true)}
              tintColor={colors.accentPrimary}
              colors={[colors.accentPrimary]}
              progressBackgroundColor={colors.bgElevated}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons
                name="folder-outline"
                size={42}
                color={colors.textMuted}
              />
              <Text style={styles.emptyTitle}>No collections yet</Text>
              <Text style={styles.emptySubtitle}>
                Group Reels for specific goals like &quot;Weekend Recipes&quot; or &quot;Study List&quot;.
              </Text>
            </View>
          }
        />
      )}

      <Pressable
        style={({ pressed }) => [styles.fab, pressed && styles.pressed]}
        onPress={() => setModalVisible(true)}
        accessibilityLabel="Create new collection"
        accessibilityRole="button"
      >
        <Ionicons name="add" size={28} color={colors.textPrimary} />
      </Pressable>

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!creating) setModalVisible(false);
        }}
      >
        <KeyboardAvoidingView
          style={styles.backdrop}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <Pressable
            style={styles.dismissArea}
            onPress={() => {
              if (!creating) setModalVisible(false);
            }}
          />
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>New Collection</Text>
              <Pressable
                style={styles.closeBtn}
                onPress={() => {
                  if (!creating) setModalVisible(false);
                }}
                accessibilityLabel="Close"
                accessibilityRole="button"
              >
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </Pressable>
            </View>

            {modalError !== null && (
              <View style={styles.modalErrorBox}>
                <Text style={styles.errorText}>{modalError}</Text>
              </View>
            )}

            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Collection name (e.g., Weekend Builds)"
              placeholderTextColor={colors.textMuted}
              editable={!creating}
            />
            <TextInput
              style={styles.input}
              value={description}
              onChangeText={setDescription}
              placeholder="Optional description"
              placeholderTextColor={colors.textMuted}
              editable={!creating}
            />
            <Pressable
              style={[styles.createBtn, creating && styles.disabled]}
              onPress={() => void handleCreateCollection()}
              disabled={creating}
              accessibilityRole="button"
            >
              {creating ? (
                <ActivityIndicator color={colors.textPrimary} />
              ) : (
                <Text style={styles.createBtnText}>Create Collection</Text>
              )}
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
    paddingBottom: spacing.md,
  },
  headerTitle: {
    ...typography.display,
    color: colors.textPrimary,
  },
  headerCount: {
    ...typography.label,
    color: colors.textSecondary,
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
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  gridContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 96,
    gap: spacing.md,
  },
  columnWrapper: {
    gap: spacing.md,
  },
  card: {
    flex: 1,
    backgroundColor: colors.bgElevated,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.sm,
    minHeight: 132,
  },
  cardPressed: {
    backgroundColor: colors.bgSurfacePressed,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: radii.tile,
    backgroundColor: colors.accentSoft,
    justifyContent: "center",
    alignItems: "center",
  },
  cardTitle: {
    ...typography.title,
    color: colors.textPrimary,
  },
  cardCount: {
    ...typography.label,
    color: colors.textSecondary,
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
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
  pressed: {
    opacity: 0.85,
  },
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0, 0, 0, 0.65)",
  },
  dismissArea: {
    flex: 1,
  },
  sheet: {
    backgroundColor: colors.bgElevated,
    borderTopLeftRadius: radii.card + 6,
    borderTopRightRadius: radii.card + 6,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  sheetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sheetTitle: {
    ...typography.headline,
    color: colors.textPrimary,
  },
  closeBtn: {
    minWidth: touchTarget.minSize,
    minHeight: touchTarget.minSize,
    justifyContent: "center",
    alignItems: "center",
  },
  modalErrorBox: {
    backgroundColor: colors.errorBg,
    borderRadius: radii.sm,
    padding: spacing.md,
  },
  input: {
    minHeight: touchTarget.minSize,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.lg,
    color: colors.textPrimary,
    ...typography.body,
  },
  createBtn: {
    minHeight: touchTarget.minSize,
    backgroundColor: colors.accentPrimary,
    borderRadius: radii.pill,
    justifyContent: "center",
    alignItems: "center",
    marginTop: spacing.xs,
  },
  disabled: {
    opacity: 0.6,
  },
  createBtnText: {
    ...typography.title,
    color: colors.textPrimary,
    fontWeight: "600",
  },
});
