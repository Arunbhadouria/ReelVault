import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  assignCollectionToReel,
  createCollection,
  fetchCollections,
} from "../features/collections/collections.service";
import { addNoteToReel } from "../features/notes/notes.service";
import {
  assignCategoryToReel,
  createCategory,
  fetchCategories,
  fetchReelById,
  saveReel,
} from "../features/reels/reels.service";
import { ApiError } from "../services/apiClient";
import { colors, radii, spacing, touchTarget, typography } from "../theme/tokens";
import type {
  CategoryRecord,
  CollectionRecord,
  ReelRecord,
} from "../types/reel.types";
import { TagSelectorSection } from "./TagSelectorSection";

const STARTER_CATEGORY_SUGGESTIONS = [
  "Technology",
  "Food",
  "Fitness",
  "Education",
  "Travel",
  "Entertainment",
  "Shopping",
  "Others",
];

interface SaveReelModalProps {
  visible: boolean;
  onClose: () => void;
  onSaved: (reel: ReelRecord) => void;
  initialUrl?: string;
  initialCaption?: string;
}

export function SaveReelModal({
  visible,
  onClose,
  onSaved,
  initialUrl,
  initialCaption,
}: SaveReelModalProps) {
  const [url, setUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [noteDraft, setNoteDraft] = useState("");

  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [collections, setCollections] = useState<CollectionRecord[]>([]);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [selectedSuggestedNames, setSelectedSuggestedNames] = useState<
    Set<string>
  >(() => new Set());
  const [selectedCollectionIds, setSelectedCollectionIds] = useState<
    Set<string>
  >(() => new Set());

  const [loadingTags, setLoadingTags] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadTagOptions = useCallback(async () => {
    setLoadingTags(true);
    try {
      const [cats, cols] = await Promise.all([
        fetchCategories(),
        fetchCollections(),
      ]);
      setCategories(cats);
      setCollections(cols);
    } catch {
      // Tag suggestions remain functional even if fetch fails transiently
    } finally {
      setLoadingTags(false);
    }
  }, []);

  useEffect(() => {
    if (visible) {
      void loadTagOptions();
      if (initialUrl) {
        setUrl(initialUrl);
        setErrorMessage(null);
      }
      if (initialCaption) {
        setCaption(initialCaption);
      }
    }
  }, [visible, loadTagOptions, initialUrl, initialCaption]);

  function resetForm() {
    setUrl("");
    setCaption("");
    setNoteDraft("");
    setSelectedCategoryIds(new Set());
    setSelectedSuggestedNames(new Set());
    setSelectedCollectionIds(new Set());
    setErrorMessage(null);
  }

  function resetAndClose() {
    if (submitting) return;
    resetForm();
    onClose();
  }

  function toggleId(setter: React.Dispatch<React.SetStateAction<Set<string>>>, id: string) {
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleCreateCategoryInline(name: string) {
    setErrorMessage(null);
    try {
      const created = await createCategory(name);
      setCategories((prev) => [...prev, created]);
      setSelectedCategoryIds((prev) => new Set(prev).add(created.id));
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError ? error.message : "Could not create category.",
      );
    }
  }

  async function handleCreateCollectionInline(name: string) {
    setErrorMessage(null);
    try {
      const created = await createCollection({ name });
      setCollections((prev) => [created, ...prev]);
      setSelectedCollectionIds((prev) => new Set(prev).add(created.id));
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Could not create collection.",
      );
    }
  }

  async function handleSave() {
    const trimmedUrl = url.trim();
    if (!trimmedUrl) {
      setErrorMessage("Paste an Instagram Reel URL first.");
      return;
    }

    setErrorMessage(null);
    setSubmitting(true);

    try {
      const trimmedCaption = caption.trim();
      const { reel } = await saveReel(
        trimmedCaption
          ? { url: trimmedUrl, caption: trimmedCaption }
          : { url: trimmedUrl },
      );

      // Materialize any tapped starter category suggestions that don't exist in DB yet
      const categoryIdsToAssign = new Set(selectedCategoryIds);
      for (const suggestedName of selectedSuggestedNames) {
        const existing = categories.find(
          (c) => c.name.trim().toLowerCase() === suggestedName.toLowerCase(),
        );
        if (existing) {
          categoryIdsToAssign.add(existing.id);
        } else {
          const created = await createCategory(suggestedName);
          categoryIdsToAssign.add(created.id);
        }
      }

      const trimmedNote = noteDraft.trim();
      const followUpTasks: Promise<unknown>[] = [
        ...[...categoryIdsToAssign].map((catId) =>
          assignCategoryToReel(reel.id, catId),
        ),
        ...[...selectedCollectionIds].map((colId) =>
          assignCollectionToReel(reel.id, colId),
        ),
      ];

      if (trimmedNote.length > 0) {
        followUpTasks.push(addNoteToReel(reel.id, trimmedNote));
      }

      if (followUpTasks.length > 0) {
        await Promise.all(followUpTasks);
      }

      const enrichedReel = await fetchReelById(reel.id);
      resetForm();
      onSaved(enrichedReel);
      onClose();
    } catch (error) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage(
          "Could not save Reel. Check your connection and try again.",
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={resetAndClose}
    >
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <Pressable style={styles.dismissArea} onPress={resetAndClose} />

        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>Save Instagram Reel</Text>
            <Pressable
              style={styles.closeButton}
              onPress={resetAndClose}
              accessibilityLabel="Close"
              accessibilityRole="button"
            >
              <Ionicons name="close" size={22} color={colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.formScroll}
          >
            {errorMessage !== null && (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            )}

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Reel URL *</Text>
              <TextInput
                style={styles.input}
                value={url}
                onChangeText={setUrl}
                placeholder="https://www.instagram.com/reel/..."
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                editable={!submitting}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Caption / Quick Title (optional)</Text>
              <TextInput
                style={styles.input}
                value={caption}
                onChangeText={setCaption}
                placeholder="e.g., 15-min garlic butter pasta"
                placeholderTextColor={colors.textMuted}
                editable={!submitting}
              />
            </View>

            {loadingTags && categories.length === 0 ? (
              <ActivityIndicator color={colors.accentPrimary} />
            ) : (
              <>
                <TagSelectorSection
                  title="Categories"
                  options={categories}
                  selectedIds={selectedCategoryIds}
                  suggestedNames={STARTER_CATEGORY_SUGGESTIONS}
                  selectedSuggestedNames={selectedSuggestedNames}
                  emptyHint="Tap + New to add a category."
                  createPlaceholder="New category (e.g., Design)"
                  onToggle={(id) => toggleId(setSelectedCategoryIds, id)}
                  onToggleSuggested={(name) =>
                    toggleId(setSelectedSuggestedNames, name)
                  }
                  onCreate={handleCreateCategoryInline}
                />

                <TagSelectorSection
                  title="Collections"
                  options={collections}
                  selectedIds={selectedCollectionIds}
                  emptyHint="No collections yet. Tap + New to create one."
                  createPlaceholder="New collection (e.g., Watch Later)"
                  onToggle={(id) => toggleId(setSelectedCollectionIds, id)}
                  onCreate={handleCreateCollectionInline}
                />
              </>
            )}

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Private Note (optional)</Text>
              <TextInput
                style={[styles.input, styles.multilineInput]}
                value={noteDraft}
                onChangeText={setNoteDraft}
                placeholder="Reminder, ingredients, timestamps..."
                placeholderTextColor={colors.textMuted}
                multiline
                numberOfLines={3}
                editable={!submitting}
              />
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.saveButton,
                submitting && styles.disabled,
                pressed && !submitting && styles.pressed,
              ]}
              onPress={() => void handleSave()}
              disabled={submitting}
              accessibilityRole="button"
            >
              {submitting ? (
                <ActivityIndicator color={colors.textPrimary} />
              ) : (
                <Text style={styles.saveButtonText}>Save to Vault</Text>
              )}
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0, 0, 0, 0.72)",
  },
  dismissArea: {
    flex: 1,
  },
  sheet: {
    maxHeight: "88%",
    backgroundColor: colors.bgElevated,
    borderTopLeftRadius: radii.card + 6,
    borderTopRightRadius: radii.card + 6,
    borderTopWidth: 1,
    borderColor: colors.borderSubtle,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },
  sheetTitle: {
    ...typography.headline,
    color: colors.textPrimary,
  },
  closeButton: {
    minWidth: touchTarget.minSize,
    minHeight: touchTarget.minSize,
    justifyContent: "center",
    alignItems: "center",
  },
  formScroll: {
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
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
  fieldGroup: {
    gap: spacing.sm,
  },
  label: {
    ...typography.label,
    color: colors.textSecondary,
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
  multilineInput: {
    minHeight: 80,
    paddingTop: spacing.md,
    textAlignVertical: "top",
  },
  saveButton: {
    minHeight: touchTarget.minSize,
    backgroundColor: colors.accentPrimary,
    borderRadius: radii.pill,
    justifyContent: "center",
    alignItems: "center",
    marginTop: spacing.xs,
  },
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    ...typography.title,
    color: colors.textPrimary,
    fontWeight: "600",
  },
});
