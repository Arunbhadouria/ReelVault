import { Ionicons } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { colors, radii, spacing, touchTarget, typography } from "../theme/tokens";

export interface TagOption {
  id: string;
  name: string;
}

interface TagSelectorSectionProps {
  title: string;
  options: TagOption[];
  selectedIds: Set<string>;
  suggestedNames?: string[];
  selectedSuggestedNames?: Set<string>;
  emptyHint: string;
  createPlaceholder: string;
  onToggle: (id: string, currentlySelected: boolean) => void | Promise<void>;
  onToggleSuggested?: (name: string) => void;
  onCreate: (name: string) => Promise<void>;
}

/**
 * Reusable YouTube Music-style pill selector section used for both
 * Categories and Collections in SaveReelModal and ReelDetailScreen.
 */
export function TagSelectorSection({
  title,
  options,
  selectedIds,
  suggestedNames = [],
  selectedSuggestedNames,
  emptyHint,
  createPlaceholder,
  onToggle,
  onToggleSuggested,
  onCreate,
}: TagSelectorSectionProps) {
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [submittingNew, setSubmittingNew] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const uncreatedSuggestions = useMemo(() => {
    const existingLower = new Set(
      options.map((opt) => opt.name.trim().toLowerCase()),
    );
    return suggestedNames.filter(
      (name) => !existingLower.has(name.trim().toLowerCase()),
    );
  }, [options, suggestedNames]);

  async function handleCreateSubmit() {
    const trimmed = newName.trim();
    if (!trimmed || submittingNew) return;

    setSubmittingNew(true);
    try {
      await onCreate(trimmed);
      setNewName("");
      setCreating(false);
    } finally {
      setSubmittingNew(false);
    }
  }

  async function handleChipPress(id: string, selected: boolean) {
    if (busyId !== null) return;
    setBusyId(id);
    try {
      await onToggle(id, selected);
    } finally {
      setBusyId(null);
    }
  }

  const hasAnyPills = options.length > 0 || uncreatedSuggestions.length > 0;

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Pressable
          style={styles.newButton}
          onPress={() => setCreating((prev) => !prev)}
          accessibilityRole="button"
        >
          <Ionicons
            name={creating ? "close" : "add"}
            size={18}
            color={colors.textPrimary}
          />
          <Text style={styles.newButtonText}>
            {creating ? "Cancel" : "New"}
          </Text>
        </Pressable>
      </View>

      {creating && (
        <View style={styles.createRow}>
          <TextInput
            style={styles.input}
            value={newName}
            onChangeText={setNewName}
            placeholder={createPlaceholder}
            placeholderTextColor={colors.textMuted}
            editable={!submittingNew}
            returnKeyType="done"
            onSubmitEditing={() => void handleCreateSubmit()}
          />
          <Pressable
            style={[styles.addButton, submittingNew && styles.disabled]}
            onPress={() => void handleCreateSubmit()}
            disabled={submittingNew}
            accessibilityRole="button"
          >
            {submittingNew ? (
              <ActivityIndicator size="small" color={colors.textPrimary} />
            ) : (
              <Text style={styles.addButtonText}>Add</Text>
            )}
          </Pressable>
        </View>
      )}

      {!hasAnyPills ? (
        <Text style={styles.emptyHint}>{emptyHint}</Text>
      ) : (
        <View style={styles.chipsWrap}>
          {options.map((opt) => {
            const selected = selectedIds.has(opt.id);
            const busy = busyId === opt.id;

            return (
              <Pressable
                key={opt.id}
                style={[styles.chip, selected && styles.chipSelected]}
                onPress={() => void handleChipPress(opt.id, selected)}
                disabled={busy}
                accessibilityRole="button"
                accessibilityState={{ selected }}
              >
                {busy ? (
                  <ActivityIndicator
                    size="small"
                    color={
                      selected ? colors.pillSelectedText : colors.textPrimary
                    }
                  />
                ) : (
                  <Text
                    style={[
                      styles.chipText,
                      selected && styles.chipTextSelected,
                    ]}
                  >
                    {opt.name}
                  </Text>
                )}
              </Pressable>
            );
          })}

          {onToggleSuggested &&
            uncreatedSuggestions.map((name) => {
              const selected = selectedSuggestedNames?.has(name) ?? false;
              return (
                <Pressable
                  key={`suggested-${name}`}
                  style={[
                    styles.chip,
                    styles.suggestionChip,
                    selected && styles.chipSelected,
                  ]}
                  onPress={() => onToggleSuggested(name)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                >
                  <Text
                    style={[
                      styles.chipText,
                      styles.suggestionText,
                      selected && styles.chipTextSelected,
                    ]}
                  >
                    {selected ? name : `+ ${name}`}
                  </Text>
                </Pressable>
              );
            })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.sm,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    ...typography.headline,
    color: colors.textPrimary,
  },
  newButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    minHeight: touchTarget.minSize,
    paddingHorizontal: spacing.md,
  },
  newButtonText: {
    ...typography.label,
    color: colors.textPrimary,
    fontWeight: "600",
  },
  createRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  input: {
    flex: 1,
    minHeight: touchTarget.minSize,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    color: colors.textPrimary,
    ...typography.body,
  },
  addButton: {
    minHeight: touchTarget.minSize,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.accentPrimary,
    borderRadius: radii.sm,
    justifyContent: "center",
    alignItems: "center",
  },
  disabled: {
    opacity: 0.6,
  },
  addButtonText: {
    ...typography.label,
    color: colors.textPrimary,
    fontWeight: "700",
  },
  emptyHint: {
    ...typography.body,
    color: colors.textMuted,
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
  suggestionChip: {
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderStyle: "dashed",
    backgroundColor: "transparent",
  },
  chipSelected: {
    backgroundColor: colors.pillSelectedBg,
    borderStyle: "solid",
    borderColor: colors.pillSelectedBg,
  },
  chipText: {
    ...typography.label,
    color: colors.textPrimary,
  },
  suggestionText: {
    color: colors.textSecondary,
  },
  chipTextSelected: {
    ...typography.label,
    color: colors.pillSelectedText,
    fontWeight: "700",
  },
});
