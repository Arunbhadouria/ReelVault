import { Ionicons } from "@expo/vector-icons";
import DateTimePicker, {
  type DateTimePickerChangeEvent,
} from "@react-native-community/datetimepicker";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  cancelReelReminderAsync,
  getScheduledReminderForReelAsync,
  scheduleReelReminderAsync,
} from "../services/notifications.service";
import { colors, radii, spacing, touchTarget, typography } from "../theme/tokens";
import type { ReelRecord } from "../types/reel.types";

interface ReminderSectionProps {
  reel: ReelRecord;
}

type PickerStep = "date" | "time" | "datetime" | null;

function formatReminderDate(date: Date): string {
  return date.toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function getTonightAtEight(): Date {
  const target = new Date();
  target.setHours(20, 0, 0, 0);
  if (target.getTime() <= Date.now() + 60_000) {
    target.setDate(target.getDate() + 1);
  }
  return target;
}

function getTomorrowAtNine(): Date {
  const target = new Date();
  target.setDate(target.getDate() + 1);
  target.setHours(9, 0, 0, 0);
  return target;
}

function getInOneHour(): Date {
  return new Date(Date.now() + 60 * 60 * 1000);
}

/**
 * Lets the user schedule or cancel an offline-capable local reminder notification
 * for a single Reel, using quick presets or an Android date/time picker.
 */
export function ReminderSection({ reel }: ReminderSectionProps) {
  const [scheduledFor, setScheduledFor] = useState<Date | null>(null);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [pickerStep, setPickerStep] = useState<PickerStep>(null);
  const [draftDate, setDraftDate] = useState<Date>(() => getInOneHour());
  const [pickerMinDate, setPickerMinDate] = useState<Date>(() => new Date());

  const refreshScheduledReminder = useCallback(async () => {
    try {
      const existing = await getScheduledReminderForReelAsync(reel.id);
      setScheduledFor(existing);
    } catch {
      // Non-fatal: simply hide active banner if scheduler query fails.
    } finally {
      setLoadingInitial(false);
    }
  }, [reel.id]);

  useEffect(() => {
    void refreshScheduledReminder();
  }, [refreshScheduledReminder]);

  async function commitReminder(fireAt: Date) {
    setSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const result = await scheduleReelReminderAsync({ reel, fireAt });
      setScheduledFor(result.scheduledFor);
      setStatusMessage(
        `Reminder scheduled for ${formatReminderDate(result.scheduledFor)}.`,
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not schedule reminder.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleCancelReminder() {
    setSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await cancelReelReminderAsync(reel.id);
      setScheduledFor(null);
      setStatusMessage("Reminder cancelled.");
    } catch {
      setErrorMessage("Could not cancel reminder.");
    } finally {
      setSaving(false);
    }
  }

  function handleOpenCustomPicker() {
    setErrorMessage(null);
    setStatusMessage(null);
    const now = new Date();
    const initial = scheduledFor ?? getInOneHour();
    setPickerMinDate(now);
    setDraftDate(initial);
    setPickerStep(Platform.OS === "ios" ? "datetime" : "date");
  }

  const handlePickerDismiss = useCallback(() => {
    setPickerStep(null);
  }, []);

  const handlePickerValueChange = useCallback(
    (_event: DateTimePickerChangeEvent, selected: Date) => {
      if (pickerStep === "date") {
        const next = new Date(draftDate);
        next.setFullYear(
          selected.getFullYear(),
          selected.getMonth(),
          selected.getDate(),
        );
        setDraftDate(next);
        setPickerStep("time");
        return;
      }

      if (pickerStep === "time") {
        const next = new Date(draftDate);
        next.setHours(selected.getHours(), selected.getMinutes(), 0, 0);
        setPickerStep(null);
        void commitReminder(next);
        return;
      }

      // iOS single-step datetime picker
      setPickerStep(null);
      void commitReminder(selected);
    },
    [draftDate, pickerStep],
  );

  const presets = [
    { key: "1h", label: "In 1 hour", getDate: getInOneHour },
    { key: "tonight", label: "Tonight 8 PM", getDate: getTonightAtEight },
    { key: "tomorrow", label: "Tomorrow 9 AM", getDate: getTomorrowAtNine },
  ];

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <Ionicons
            name="alarm-outline"
            size={18}
            color={colors.textPrimary}
          />
          <Text style={styles.sectionTitle}>Remind Me</Text>
        </View>
        {saving && <ActivityIndicator size="small" color={colors.accentPrimary} />}
      </View>

      <Text style={styles.helperText}>
        Get a notification on this phone to revisit this Reel (works offline too).
      </Text>

      {loadingInitial ? (
        <ActivityIndicator size="small" color={colors.textSecondary} />
      ) : scheduledFor ? (
        <View style={styles.activeBanner}>
          <View style={styles.activeInfo}>
            <Text style={styles.activeLabel}>Scheduled Reminder</Text>
            <Text style={styles.activeTime}>
              {formatReminderDate(scheduledFor)}
            </Text>
          </View>
          <Pressable
            style={({ pressed }) => [
              styles.cancelButton,
              pressed && styles.pressed,
            ]}
            onPress={() => void handleCancelReminder()}
            disabled={saving}
            accessibilityRole="button"
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={styles.presetsWrap}>
        {presets.map((preset) => (
          <Pressable
            key={preset.key}
            style={({ pressed }) => [
              styles.presetChip,
              pressed && styles.pressed,
              saving && styles.disabled,
            ]}
            onPress={() => void commitReminder(preset.getDate())}
            disabled={saving}
            accessibilityRole="button"
          >
            <Text style={styles.presetText}>{preset.label}</Text>
          </Pressable>
        ))}

        <Pressable
          style={({ pressed }) => [
            styles.presetChip,
            styles.customChip,
            pressed && styles.pressed,
            saving && styles.disabled,
          ]}
          onPress={handleOpenCustomPicker}
          disabled={saving}
          accessibilityRole="button"
        >
          <Ionicons
            name="calendar-outline"
            size={15}
            color={colors.textPrimary}
          />
          <Text style={styles.presetText}>Custom</Text>
        </Pressable>
      </View>

      {statusMessage !== null && (
        <Text style={styles.statusText}>{statusMessage}</Text>
      )}
      {errorMessage !== null && (
        <Text style={styles.errorText}>{errorMessage}</Text>
      )}

      {pickerStep !== null && (
        <DateTimePicker
          value={draftDate}
          mode={pickerStep}
          minimumDate={pickerStep === "time" ? undefined : pickerMinDate}
          onValueChange={handlePickerValueChange}
          onDismiss={handlePickerDismiss}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.sm,
    backgroundColor: colors.bgElevated,
    borderRadius: radii.card,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  sectionTitle: {
    ...typography.headline,
    color: colors.textPrimary,
  },
  helperText: {
    ...typography.label,
    color: colors.textSecondary,
  },
  activeBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    backgroundColor: colors.accentSoft,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  activeInfo: {
    flex: 1,
    gap: 2,
  },
  activeLabel: {
    ...typography.label,
    color: colors.accentPrimary,
    fontWeight: "700",
  },
  activeTime: {
    ...typography.title,
    color: colors.textPrimary,
  },
  cancelButton: {
    minHeight: touchTarget.minSize,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.bgSurface,
    justifyContent: "center",
    alignItems: "center",
  },
  cancelButtonText: {
    ...typography.label,
    color: colors.errorText,
    fontWeight: "600",
  },
  presetsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  presetChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    minHeight: touchTarget.minSize,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  customChip: {
    borderColor: colors.accentPrimary,
  },
  presetText: {
    ...typography.label,
    color: colors.textPrimary,
    fontWeight: "600",
  },
  statusText: {
    ...typography.label,
    color: colors.successText,
  },
  errorText: {
    ...typography.label,
    color: colors.errorText,
  },
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.55,
  },
});
