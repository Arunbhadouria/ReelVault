import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { colors, radii, spacing, touchTarget, typography } from "../theme/tokens";
import type { NoteRecord } from "../types/reel.types";

interface NotesSectionProps {
  notes: NoteRecord[];
  onAddNote: (content: string) => Promise<void>;
  onUpdateNote: (noteId: string, content: string) => Promise<void>;
  onDeleteNote: (noteId: string) => Promise<void>;
}

export function NotesSection({
  notes,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
}: NotesSectionProps) {
  const [draft, setDraft] = useState("");
  const [adding, setAdding] = useState(false);

  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  async function handleAdd() {
    const trimmed = draft.trim();
    if (!trimmed || adding) return;

    setAdding(true);
    try {
      await onAddNote(trimmed);
      setDraft("");
    } finally {
      setAdding(false);
    }
  }

  function startEditing(note: NoteRecord) {
    setEditingNoteId(note.id);
    setEditDraft(note.content);
  }

  async function handleSaveEdit() {
    const trimmed = editDraft.trim();
    if (!editingNoteId || !trimmed || savingEdit) return;

    setSavingEdit(true);
    try {
      await onUpdateNote(editingNoteId, trimmed);
      setEditingNoteId(null);
      setEditDraft("");
    } finally {
      setSavingEdit(false);
    }
  }

  function confirmDelete(noteId: string) {
    Alert.alert("Delete note?", "This private note will be permanently removed.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => void onDeleteNote(noteId),
      },
    ]);
  }

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Private Notes</Text>

      <View style={styles.composer}>
        <TextInput
          style={styles.input}
          value={draft}
          onChangeText={setDraft}
          placeholder="Add a reminder, recipe step, or takeaway..."
          placeholderTextColor={colors.textMuted}
          multiline
          editable={!adding}
        />
        <Pressable
          style={[styles.postButton, adding && styles.disabled]}
          onPress={() => void handleAdd()}
          disabled={adding}
          accessibilityLabel="Add note"
          accessibilityRole="button"
        >
          {adding ? (
            <ActivityIndicator size="small" color={colors.textPrimary} />
          ) : (
            <Text style={styles.postButtonText}>Save Note</Text>
          )}
        </Pressable>
      </View>

      {notes.length === 0 ? (
        <Text style={styles.emptyHint}>No notes yet for this Reel.</Text>
      ) : (
        <View style={styles.notesList}>
          {notes.map((note) => {
            const isEditing = editingNoteId === note.id;

            return (
              <View key={note.id} style={styles.noteCard}>
                {isEditing ? (
                  <View style={styles.editContainer}>
                    <TextInput
                      style={styles.input}
                      value={editDraft}
                      onChangeText={setEditDraft}
                      multiline
                      editable={!savingEdit}
                    />
                    <View style={styles.editActions}>
                      <Pressable
                        style={styles.cancelEditButton}
                        onPress={() => setEditingNoteId(null)}
                        disabled={savingEdit}
                        accessibilityRole="button"
                      >
                        <Text style={styles.cancelEditText}>Cancel</Text>
                      </Pressable>
                      <Pressable
                        style={styles.saveEditButton}
                        onPress={() => void handleSaveEdit()}
                        disabled={savingEdit}
                        accessibilityRole="button"
                      >
                        {savingEdit ? (
                          <ActivityIndicator size="small" color={colors.textPrimary} />
                        ) : (
                          <Text style={styles.saveEditText}>Update</Text>
                        )}
                      </Pressable>
                    </View>
                  </View>
                ) : (
                  <>
                    <Text style={styles.noteContent}>{note.content}</Text>
                    <View style={styles.noteActions}>
                      <Pressable
                        style={styles.iconButton}
                        onPress={() => startEditing(note)}
                        accessibilityLabel="Edit note"
                        accessibilityRole="button"
                      >
                        <Ionicons
                          name="create-outline"
                          size={18}
                          color={colors.textSecondary}
                        />
                      </Pressable>
                      <Pressable
                        style={styles.iconButton}
                        onPress={() => confirmDelete(note.id)}
                        accessibilityLabel="Delete note"
                        accessibilityRole="button"
                      >
                        <Ionicons
                          name="trash-outline"
                          size={18}
                          color={colors.errorText}
                        />
                      </Pressable>
                    </View>
                  </>
                )}
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.md,
  },
  sectionTitle: {
    ...typography.headline,
    color: colors.textPrimary,
  },
  composer: {
    gap: spacing.sm,
  },
  input: {
    minHeight: touchTarget.minSize,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    color: colors.textPrimary,
    ...typography.body,
    textAlignVertical: "top",
  },
  postButton: {
    minHeight: touchTarget.minSize,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: radii.pill,
    justifyContent: "center",
    alignItems: "center",
  },
  disabled: {
    opacity: 0.6,
  },
  postButtonText: {
    ...typography.title,
    color: colors.textPrimary,
    fontWeight: "600",
  },
  emptyHint: {
    ...typography.body,
    color: colors.textMuted,
  },
  notesList: {
    gap: spacing.sm,
  },
  noteCard: {
    backgroundColor: colors.bgElevated,
    borderRadius: radii.card,
    padding: spacing.md,
    gap: spacing.xs,
  },
  noteContent: {
    ...typography.body,
    color: colors.textPrimary,
  },
  noteActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  iconButton: {
    minWidth: touchTarget.minSize,
    minHeight: touchTarget.minSize,
    justifyContent: "center",
    alignItems: "center",
  },
  editContainer: {
    gap: spacing.sm,
  },
  editActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: spacing.sm,
  },
  cancelEditButton: {
    minHeight: touchTarget.minSize,
    paddingHorizontal: spacing.md,
    justifyContent: "center",
  },
  cancelEditText: {
    ...typography.label,
    color: colors.textSecondary,
  },
  saveEditButton: {
    minHeight: touchTarget.minSize,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.accentPrimary,
    borderRadius: radii.pill,
    justifyContent: "center",
    alignItems: "center",
  },
  saveEditText: {
    ...typography.label,
    color: colors.textPrimary,
    fontWeight: "700",
  },
});
