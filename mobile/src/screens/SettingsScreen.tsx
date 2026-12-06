import { useFocusEffect } from "@react-navigation/native";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AmbientHeaderGlow } from "../components/AmbientHeaderGlow";
import {
  fetchPreferences,
  updatePreferences,
  type CustomSchedule,
  type RediscoveryFrequency,
  type UserPreferenceRecord,
} from "../features/preferences/preferences.service";
import { ApiError } from "../services/apiClient";
import { registerDevicePushTokenAsync } from "../services/notifications.service";
import { useAuth } from "../store/AuthContext";
import { colors, radii, spacing, touchTarget, typography } from "../theme/tokens";

const FREQUENCIES: Array<{ key: RediscoveryFrequency; label: string }> = [
  { key: "DAILY", label: "Daily" },
  { key: "WEEKLY", label: "Weekly" },
  { key: "CUSTOM", label: "Custom" },
];

const WEEKDAYS = [
  { day: 0, label: "S" },
  { day: 1, label: "M" },
  { day: 2, label: "T" },
  { day: 3, label: "W" },
  { day: 4, label: "T" },
  { day: 5, label: "F" },
  { day: 6, label: "S" },
];

const DEFAULT_CUSTOM_SCHEDULE: CustomSchedule = {
  preferredHourUtc: 14,
  daysOfWeek: [1, 3, 5],
};

export function SettingsScreen() {
  const { user, signOut } = useAuth();
  const [pref, setPref] = useState<UserPreferenceRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pushStatusMessage, setPushStatusMessage] = useState<string | null>(
    null,
  );

  const loadPreferences = useCallback(async () => {
    setErrorMessage(null);
    try {
      const data = await fetchPreferences();
      setPref(data);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Could not load preferences.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadPreferences();
    }, [loadPreferences]),
  );

  async function applyUpdate(patch: Parameters<typeof updatePreferences>[0]) {
    if (!pref) return;
    const previous = pref;
    setErrorMessage(null);
    setPref({ ...pref, ...patch } as UserPreferenceRecord);

    try {
      const updated = await updatePreferences(patch);
      setPref(updated);
    } catch (error) {
      setPref(previous);
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Failed to save preference change.",
      );
    }
  }

  async function handleTogglePushNotifications(value: boolean) {
    setPushStatusMessage(null);
    await applyUpdate({ notificationsEnabled: value });
    if (!value) return;

    const result = await registerDevicePushTokenAsync();
    setPushStatusMessage(result.message);
  }

  function handleSelectFrequency(freq: RediscoveryFrequency) {
    if (!pref) return;
    if (freq === "CUSTOM" && !pref.customSchedule) {
      void applyUpdate({
        frequency: "CUSTOM",
        customSchedule: DEFAULT_CUSTOM_SCHEDULE,
      });
    } else {
      void applyUpdate({ frequency: freq });
    }
  }

  function handleToggleDay(day: number) {
    if (!pref) return;
    const current = pref.customSchedule ?? DEFAULT_CUSTOM_SCHEDULE;
    const exists = current.daysOfWeek.includes(day);
    const nextDays = exists
      ? current.daysOfWeek.filter((d) => d !== day)
      : [...current.daysOfWeek, day].sort((a, b) => a - b);

    if (nextDays.length === 0) {
      setErrorMessage("Keep at least one day selected for a custom schedule.");
      return;
    }

    void applyUpdate({
      frequency: "CUSTOM",
      customSchedule: { ...current, daysOfWeek: nextDays },
    });
  }

  function handleAdjustHour(delta: number) {
    if (!pref) return;
    const current = pref.customSchedule ?? DEFAULT_CUSTOM_SCHEDULE;
    const nextHour = (current.preferredHourUtc + delta + 24) % 24;
    void applyUpdate({
      frequency: "CUSTOM",
      customSchedule: { ...current, preferredHourUtc: nextHour },
    });
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <AmbientHeaderGlow />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Settings</Text>

        {errorMessage !== null && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.label}>Signed in account</Text>
          <Text style={styles.email}>{user?.email ?? "Unknown"}</Text>
        </View>

        {loading && !pref ? (
          <ActivityIndicator
            style={styles.loader}
            color={colors.accentPrimary}
          />
        ) : pref ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Rediscovery &amp; Alerts</Text>

            <View style={styles.switchRow}>
              <View style={styles.switchInfo}>
                <Text style={styles.rowTitle}>Enable Rediscovery</Text>
                <Text style={styles.rowSubtitle}>
                  Surface older saved Reels in Home
                </Text>
              </View>
              <Switch
                value={pref.rediscoveryEnabled}
                onValueChange={(value) =>
                  void applyUpdate({ rediscoveryEnabled: value })
                }
                trackColor={{
                  false: colors.bgSurface,
                  true: colors.accentPrimary,
                }}
                thumbColor={colors.textPrimary}
              />
            </View>

            <View style={styles.switchRow}>
              <View style={styles.switchInfo}>
                <Text style={styles.rowTitle}>Push Notifications</Text>
                <Text style={styles.rowSubtitle}>
                  {pushStatusMessage ??
                    "Sync this phone for Rediscovery push alerts"}
                </Text>
              </View>
              <Switch
                value={pref.notificationsEnabled}
                onValueChange={(value) =>
                  void handleTogglePushNotifications(value)
                }
                trackColor={{
                  false: colors.bgSurface,
                  true: colors.accentPrimary,
                }}
                thumbColor={colors.textPrimary}
              />
            </View>

            <Text style={styles.label}>Cadence</Text>
            <View style={styles.chipsRow}>
              {FREQUENCIES.map((item) => {
                const selected = pref.frequency === item.key;
                return (
                  <Pressable
                    key={item.key}
                    style={[styles.chip, selected && styles.chipSelected]}
                    onPress={() => handleSelectFrequency(item.key)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        selected && styles.chipTextSelected,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {pref.frequency === "CUSTOM" && pref.customSchedule && (
              <View style={styles.customBox}>
                <Text style={styles.label}>Custom Days</Text>
                <View style={styles.daysRow}>
                  {WEEKDAYS.map((d) => {
                    const active = pref.customSchedule?.daysOfWeek.includes(
                      d.day,
                    );
                    return (
                      <Pressable
                        key={d.day}
                        style={[styles.dayBtn, active && styles.dayBtnActive]}
                        onPress={() => handleToggleDay(d.day)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: !!active }}
                      >
                        <Text
                          style={[
                            styles.dayText,
                            active && styles.dayTextActive,
                          ]}
                        >
                          {d.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <View style={styles.hourRow}>
                  <Text style={styles.rowTitle}>
                    Preferred Hour (UTC):{" "}
                    {String(pref.customSchedule.preferredHourUtc).padStart(
                      2,
                      "0",
                    )}
                    :00
                  </Text>
                  <View style={styles.hourBtns}>
                    <Pressable
                      style={styles.stepBtn}
                      onPress={() => handleAdjustHour(-1)}
                      accessibilityLabel="Decrease hour"
                      accessibilityRole="button"
                    >
                      <Text style={styles.stepBtnText}>-</Text>
                    </Pressable>
                    <Pressable
                      style={styles.stepBtn}
                      onPress={() => handleAdjustHour(1)}
                      accessibilityLabel="Increase hour"
                      accessibilityRole="button"
                    >
                      <Text style={styles.stepBtnText}>+</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            )}
          </View>
        ) : null}

        <Pressable
          style={({ pressed }) => [
            styles.signOutButton,
            pressed && styles.pressed,
          ]}
          onPress={() => void signOut()}
          accessibilityRole="button"
        >
          <Text style={styles.signOutText}>Sign Out</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgCanvas,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  title: {
    ...typography.display,
    color: colors.textPrimary,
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
  loader: {
    marginVertical: spacing.xl,
  },
  card: {
    backgroundColor: colors.bgElevated,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.md,
  },
  sectionTitle: {
    ...typography.headline,
    color: colors.textPrimary,
  },
  label: {
    ...typography.label,
    color: colors.textSecondary,
  },
  email: {
    ...typography.title,
    color: colors.textPrimary,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  switchInfo: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    ...typography.title,
    color: colors.textPrimary,
  },
  rowSubtitle: {
    ...typography.label,
    color: colors.textSecondary,
  },
  chipsRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  chip: {
    flex: 1,
    minHeight: touchTarget.minSize,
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
  customBox: {
    gap: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  daysRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.xs,
  },
  dayBtn: {
    width: 40,
    height: touchTarget.minSize,
    borderRadius: radii.pill,
    backgroundColor: colors.bgSurface,
    justifyContent: "center",
    alignItems: "center",
  },
  dayBtnActive: {
    backgroundColor: colors.pillSelectedBg,
  },
  dayText: {
    ...typography.label,
    color: colors.textPrimary,
  },
  dayTextActive: {
    ...typography.label,
    color: colors.pillSelectedText,
    fontWeight: "700",
  },
  hourRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  hourBtns: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  stepBtn: {
    width: touchTarget.minSize,
    height: touchTarget.minSize,
    borderRadius: radii.sm,
    backgroundColor: colors.bgSurface,
    justifyContent: "center",
    alignItems: "center",
  },
  stepBtnText: {
    ...typography.headline,
    color: colors.textPrimary,
  },
  signOutButton: {
    minHeight: touchTarget.minSize,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: radii.pill,
    justifyContent: "center",
    alignItems: "center",
  },
  pressed: {
    backgroundColor: colors.bgSurfacePressed,
  },
  signOutText: {
    ...typography.title,
    color: colors.textPrimary,
    fontWeight: "600",
  },
});
