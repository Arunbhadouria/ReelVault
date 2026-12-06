import { Ionicons } from "@expo/vector-icons";
import type { RouteProp } from "@react-navigation/native";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { AmbientHeaderGlow } from "../components/AmbientHeaderGlow";
import { NotesSection } from "../components/NotesSection";
import { ReelTile } from "../components/ReelTile";
import { ReminderSection } from "../components/ReminderSection";
import { TagSelectorSection } from "../components/TagSelectorSection";
import {
  assignCollectionToReel,
  createCollection,
  fetchCollections,
  removeCollectionFromReel,
} from "../features/collections/collections.service";
import {
  addNoteToReel,
  deleteNote,
  fetchNotesForReel,
  updateNote,
} from "../features/notes/notes.service";
import {
  assignCategoryToReel,
  createCategory,
  deleteReel,
  fetchCategories,
  fetchReelById,
  removeCategoryFromReel,
  updateReel,
} from "../features/reels/reels.service";
import type { RootStackParamList } from "../navigation/types";
import { ApiError } from "../services/apiClient";
import { cancelReelReminderAsync } from "../services/notifications.service";
import {
  colors,
  radii,
  spacing,
  statusBadgeStyles,
  touchTarget,
  typography,
} from "../theme/tokens";
import {
  extractReelShortcode,
  type CategoryRecord,
  type CollectionRecord,
  type NoteRecord,
  type ReelRecord,
  type ReelStatus,
} from "../types/reel.types";

const STATUS_ORDER: ReelStatus[] = [
  "TO_WATCH",
  "WATCHED",
  "COMPLETED",
  "ARCHIVED",
];

export function ReelDetailScreen() {
  const route = useRoute<RouteProp<RootStackParamList, "ReelDetail">>();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { reelId, initialReel } = route.params;

  const [reel, setReel] = useState<ReelRecord | null>(initialReel ?? null);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [collections, setCollections] = useState<CollectionRecord[]>([]);
  const [notes, setNotes] = useState<NoteRecord[]>([]);

  const [loading, setLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [editingCaption, setEditingCaption] = useState(false);
  const [captionDraft, setCaptionDraft] = useState(initialReel?.caption ?? "");
  const [savingCaption, setSavingCaption] = useState(false);

  const loadAllDetails = useCallback(async () => {
    setErrorBanner(null);
    try {
      const [freshReel, allCategories, allCollections, reelNotes] =
        await Promise.all([
          fetchReelById(reelId),
          fetchCategories(),
          fetchCollections(),
          fetchNotesForReel(reelId),
        ]);

      setReel(freshReel);
      setCaptionDraft(freshReel.caption ?? "");
      setCategories(allCategories);
      setCollections(allCollections);
      setNotes(reelNotes);
    } catch (error) {
      setErrorBanner(
        error instanceof ApiError
          ? error.message
          : "Could not load full Reel details.",
      );
    } finally {
      setLoading(false);
    }
  }, [reelId]);

  useEffect(() => {
    void loadAllDetails();
  }, [loadAllDetails]);

  const selectedCategoryIds = useMemo(
    () => new Set((reel?.categories ?? []).map((c) => c.id)),
    [reel?.categories],
  );

  const selectedCollectionIds = useMemo(
    () => new Set((reel?.collections ?? []).map((c) => c.id)),
    [reel?.collections],
  );

  async function handleOpenInstagram() {
    if (!reel) return;
    const targetUrl = reel.normalizedUrl || reel.url;
    try {
      await Linking.openURL(targetUrl);
    } catch {
      setErrorBanner("Could not open Instagram link on this device.");
    }
  }

  async function handleStatusChange(nextStatus: ReelStatus) {
    if (!reel || reel.status === nextStatus) return;
    const previousStatus = reel.status;

    setReel({ ...reel, status: nextStatus });
    try {
      const updated = await updateReel(reel.id, { status: nextStatus });
      setReel((prev) => (prev ? { ...prev, status: updated.status } : updated));
    } catch (error) {
      setReel({ ...reel, status: previousStatus });
      setErrorBanner(
        error instanceof ApiError ? error.message : "Failed to update status.",
      );
    }
  }

  async function handleSaveCaption() {
    if (!reel || savingCaption) return;
    const trimmed = captionDraft.trim();
    const nextCaption = trimmed.length > 0 ? trimmed : null;

    setSavingCaption(true);
    try {
      const updated = await updateReel(reel.id, { caption: nextCaption });
      setReel((prev) =>
        prev ? { ...prev, caption: updated.caption } : updated,
      );
      setEditingCaption(false);
    } catch (error) {
      setErrorBanner(
        error instanceof ApiError ? error.message : "Failed to update caption.",
      );
    } finally {
      setSavingCaption(false);
    }
  }

  async function handleToggleCategory(categoryId: string, selected: boolean) {
    if (!reel) return;
    try {
      if (selected) {
        await removeCategoryFromReel(reel.id, categoryId);
        setReel({
          ...reel,
          categories: (reel.categories ?? []).filter((c) => c.id !== categoryId),
        });
      } else {
        await assignCategoryToReel(reel.id, categoryId);
        const target = categories.find((c) => c.id === categoryId);
        if (target) {
          setReel({
            ...reel,
            categories: [...(reel.categories ?? []), { id: target.id, name: target.name }],
          });
        }
      }
    } catch (error) {
      setErrorBanner(
        error instanceof ApiError ? error.message : "Failed to update category.",
      );
    }
  }

  async function handleCreateCategory(name: string) {
    if (!reel) return;
    try {
      const created = await createCategory(name);
      setCategories((prev) => [...prev, created]);
      await assignCategoryToReel(reel.id, created.id);
      setReel({
        ...reel,
        categories: [...(reel.categories ?? []), { id: created.id, name: created.name }],
      });
    } catch (error) {
      setErrorBanner(
        error instanceof ApiError ? error.message : "Failed to create category.",
      );
    }
  }

  async function handleToggleCollection(
    collectionId: string,
    selected: boolean,
  ) {
    if (!reel) return;
    try {
      if (selected) {
        await removeCollectionFromReel(reel.id, collectionId);
        setReel({
          ...reel,
          collections: (reel.collections ?? []).filter(
            (c) => c.id !== collectionId,
          ),
        });
      } else {
        await assignCollectionToReel(reel.id, collectionId);
        const target = collections.find((c) => c.id === collectionId);
        if (target) {
          setReel({
            ...reel,
            collections: [
              ...(reel.collections ?? []),
              { id: target.id, name: target.name },
            ],
          });
        }
      }
    } catch (error) {
      setErrorBanner(
        error instanceof ApiError
          ? error.message
          : "Failed to update collection.",
      );
    }
  }

  async function handleCreateCollection(name: string) {
    if (!reel) return;
    try {
      const created = await createCollection({ name });
      setCollections((prev) => [created, ...prev]);
      await assignCollectionToReel(reel.id, created.id);
      setReel({
        ...reel,
        collections: [
          ...(reel.collections ?? []),
          { id: created.id, name: created.name },
        ],
      });
    } catch (error) {
      setErrorBanner(
        error instanceof ApiError
          ? error.message
          : "Failed to create collection.",
      );
    }
  }

  async function handleAddNote(content: string) {
    try {
      const created = await addNoteToReel(reelId, content);
      setNotes((prev) => [...prev, created]);
    } catch (error) {
      setErrorBanner(
        error instanceof ApiError ? error.message : "Failed to add note.",
      );
    }
  }

  async function handleUpdateNote(noteId: string, content: string) {
    try {
      const updated = await updateNote(noteId, content);
      setNotes((prev) => prev.map((n) => (n.id === noteId ? updated : n)));
    } catch (error) {
      setErrorBanner(
        error instanceof ApiError ? error.message : "Failed to update note.",
      );
    }
  }

  async function handleDeleteNote(noteId: string) {
    try {
      await deleteNote(noteId);
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
    } catch (error) {
      setErrorBanner(
        error instanceof ApiError ? error.message : "Failed to delete note.",
      );
    }
  }

  function confirmDeleteReel() {
    Alert.alert(
      "Remove this Reel?",
      "This removes the Reel and all its private notes from your ReelVault.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            void deleteReel(reelId)
              .then(() => {
                void cancelReelReminderAsync(reelId);
                navigation.goBack();
              })
              .catch((error: unknown) => {
                setErrorBanner(
                  error instanceof ApiError
                    ? error.message
                    : "Failed to delete Reel.",
                );
              });
          },
        },
      ],
    );
  }

  if (loading && !reel) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.accentPrimary} />
      </View>
    );
  }

  if (!reel) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorHeading}>Reel could not be loaded</Text>
        <Pressable style={styles.retryButton} onPress={() => void loadAllDetails()}>
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  const primaryCategory = reel.categories?.[0]?.name;
  const displayTitle =
    reel.caption?.trim() ||
    `Instagram Reel · ${extractReelShortcode(reel.normalizedUrl)}`;

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <AmbientHeaderGlow />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {errorBanner !== null && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{errorBanner}</Text>
          </View>
        )}

        <View style={styles.heroRow}>
          <ReelTile
            thumbnailUrl={reel.thumbnailUrl}
            categoryName={primaryCategory}
            size={84}
            borderRadius={radii.card}
          />
          <View style={styles.heroInfo}>
            <Text style={styles.heroTitle}>{displayTitle}</Text>
            <Text style={styles.heroUrl} numberOfLines={1}>
              {reel.normalizedUrl}
            </Text>
            <Pressable
              style={styles.editCaptionLink}
              onPress={() => setEditingCaption((prev) => !prev)}
              accessibilityRole="button"
            >
              <Ionicons
                name="pencil-outline"
                size={14}
                color={colors.textSecondary}
              />
              <Text style={styles.editCaptionText}>
                {editingCaption ? "Close editor" : "Edit caption"}
              </Text>
            </Pressable>
          </View>
        </View>

        {editingCaption && (
          <View style={styles.captionEditor}>
            <TextInput
              style={styles.captionInput}
              value={captionDraft}
              onChangeText={setCaptionDraft}
              placeholder="Write a memorable title or caption..."
              placeholderTextColor={colors.textMuted}
              multiline
              editable={!savingCaption}
            />
            <Pressable
              style={[styles.saveCaptionButton, savingCaption && styles.disabled]}
              onPress={() => void handleSaveCaption()}
              disabled={savingCaption}
              accessibilityRole="button"
            >
              {savingCaption ? (
                <ActivityIndicator size="small" color={colors.textPrimary} />
              ) : (
                <Text style={styles.saveCaptionText}>Save Caption</Text>
              )}
            </Pressable>
          </View>
        )}

        <Pressable
          style={({ pressed }) => [
            styles.openButton,
            pressed && styles.pressed,
          ]}
          onPress={() => void handleOpenInstagram()}
          accessibilityRole="button"
        >
          <Ionicons
            name="open-outline"
            size={20}
            color={colors.textPrimary}
          />
          <Text style={styles.openButtonText}>Open in Instagram</Text>
        </Pressable>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Viewing Status</Text>
          <View style={styles.chipsWrap}>
            {STATUS_ORDER.map((status) => {
              const selected = reel.status === status;
              const styleDef = statusBadgeStyles[status];

              return (
                <Pressable
                  key={status}
                  style={[styles.chip, selected && styles.chipSelected]}
                  onPress={() => void handleStatusChange(status)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                >
                  <Text
                    style={[
                      styles.chipText,
                      selected && styles.chipTextSelected,
                    ]}
                  >
                    {styleDef.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <TagSelectorSection
          title="Categories"
          options={categories}
          selectedIds={selectedCategoryIds}
          emptyHint="No categories yet. Tap + New to create one."
          createPlaceholder="Category name (e.g., Food)"
          onToggle={handleToggleCategory}
          onCreate={handleCreateCategory}
        />

        <TagSelectorSection
          title="Collections"
          options={collections}
          selectedIds={selectedCollectionIds}
          emptyHint="No collections yet. Tap + New to group Reels."
          createPlaceholder="Collection name (e.g., Weekend Ideas)"
          onToggle={handleToggleCollection}
          onCreate={handleCreateCollection}
        />

        <ReminderSection reel={reel} />

        <NotesSection
          notes={notes}
          onAddNote={handleAddNote}
          onUpdateNote={handleUpdateNote}
          onDeleteNote={handleDeleteNote}
        />

        <Pressable
          style={({ pressed }) => [
            styles.deleteReelButton,
            pressed && styles.pressed,
          ]}
          onPress={confirmDeleteReel}
          accessibilityRole="button"
        >
          <Ionicons name="trash-outline" size={18} color={colors.errorText} />
          <Text style={styles.deleteReelText}>Delete Reel from Vault</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.bgCanvas,
  },
  centered: {
    flex: 1,
    backgroundColor: colors.bgCanvas,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.xl,
    gap: spacing.md,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl * 2,
    gap: spacing.xl,
  },
  errorBanner: {
    backgroundColor: colors.errorBg,
    borderRadius: radii.sm,
    padding: spacing.md,
  },
  errorText: {
    ...typography.body,
    color: colors.errorText,
  },
  errorHeading: {
    ...typography.headline,
    color: colors.textPrimary,
  },
  retryButton: {
    minHeight: touchTarget.minSize,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.pill,
    backgroundColor: colors.bgSurface,
    justifyContent: "center",
  },
  retryText: {
    ...typography.title,
    color: colors.textPrimary,
  },
  heroRow: {
    flexDirection: "row",
    gap: spacing.md,
    alignItems: "center",
  },
  heroInfo: {
    flex: 1,
    gap: spacing.xs,
  },
  heroTitle: {
    ...typography.headline,
    color: colors.textPrimary,
  },
  heroUrl: {
    ...typography.label,
    color: colors.textMuted,
  },
  editCaptionLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    minHeight: touchTarget.minSize,
    alignSelf: "flex-start",
  },
  editCaptionText: {
    ...typography.label,
    color: colors.textSecondary,
  },
  captionEditor: {
    gap: spacing.sm,
  },
  captionInput: {
    minHeight: 68,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: radii.sm,
    padding: spacing.md,
    color: colors.textPrimary,
    ...typography.body,
    textAlignVertical: "top",
  },
  saveCaptionButton: {
    minHeight: touchTarget.minSize,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: radii.pill,
    justifyContent: "center",
    alignItems: "center",
  },
  saveCaptionText: {
    ...typography.title,
    color: colors.textPrimary,
    fontWeight: "600",
  },
  openButton: {
    flexDirection: "row",
    gap: spacing.sm,
    minHeight: touchTarget.minSize,
    backgroundColor: colors.accentPrimary,
    borderRadius: radii.pill,
    justifyContent: "center",
    alignItems: "center",
  },
  openButtonText: {
    ...typography.title,
    color: colors.textPrimary,
    fontWeight: "600",
  },
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.6,
  },
  section: {
    gap: spacing.sm,
  },
  sectionTitle: {
    ...typography.headline,
    color: colors.textPrimary,
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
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
    fontWeight: "700",
  },
  deleteReelButton: {
    flexDirection: "row",
    gap: spacing.sm,
    minHeight: touchTarget.minSize,
    backgroundColor: colors.errorBg,
    borderRadius: radii.pill,
    justifyContent: "center",
    alignItems: "center",
    marginTop: spacing.sm,
  },
  deleteReelText: {
    ...typography.title,
    color: colors.errorText,
    fontWeight: "600",
  },
});
