import { createNativeStackNavigator } from "@react-navigation/native-stack";
import * as Notifications from "expo-notifications";
import { useShareIntentContext } from "expo-share-intent";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  StyleSheet,
  View,
} from "react-native";
import { SaveReelModal } from "../components/SaveReelModal";
import { CollectionDetailScreen } from "../screens/CollectionDetailScreen";
import { LoginScreen } from "../screens/LoginScreen";
import { ReelDetailScreen } from "../screens/ReelDetailScreen";
import { RegisterScreen } from "../screens/RegisterScreen";
import { extractReelIdFromNotificationResponse } from "../services/notifications.service";
import {
  extractSharedReelInput,
  type SharedReelInput,
} from "../services/shareIntent.service";
import { useAuth } from "../store/AuthContext";
import { colors } from "../theme/tokens";
import type { ReelRecord } from "../types/reel.types";
import { MainTabs } from "./MainTabs";
import {
  navigateToReelDetail,
  navigateToReelFromNotification,
} from "./navigationRef";
import type { RootStackParamList } from "./types";

const Stack = createNativeStackNavigator<RootStackParamList>();

function getNotificationResponseKey(
  response: Notifications.NotificationResponse | null | undefined,
): string | null {
  if (!response) return null;
  return `${response.notification.date}:${response.notification.request.identifier}`;
}

export function RootNavigator() {
  const { user, isBootstrapping } = useAuth();
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [appState, setAppState] = useState(AppState.currentState);
  const [pendingTap, setPendingTap] = useState<{
    reelId: string;
    key: string;
  } | null>(null);
  const { hasShareIntent, shareIntent, resetShareIntent } =
    useShareIntentContext();
  const [pendingShare, setPendingShare] = useState<SharedReelInput | null>(
    null,
  );
  const handledResponseKeyRef = useRef<string | null>(null);
  const lastNotificationResponse = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (!hasShareIntent) return;
    const extracted = extractSharedReelInput(shareIntent);
    if (extracted) {
      setPendingShare(extracted);
      resetShareIntent();
    }
  }, [hasShareIntent, shareIntent, resetShareIntent]);

  const handleCloseShareModal = useCallback(() => {
    setPendingShare(null);
    resetShareIntent();
  }, [resetShareIntent]);

  const handleSavedSharedReel = useCallback(
    (savedReel: ReelRecord) => {
      setPendingShare(null);
      resetShareIntent();
      requestAnimationFrame(() => {
        navigateToReelDetail(savedReel.id, savedReel);
      });
    },
    [resetShareIntent],
  );

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      setAppState(nextState);
    });
    return () => subscription.remove();
  }, []);

  const queueNotificationResponse = useCallback(
    (response: Notifications.NotificationResponse | null | undefined) => {
      const reelId = extractReelIdFromNotificationResponse(response);
      const key = getNotificationResponseKey(response);
      if (!reelId || !key || handledResponseKeyRef.current === key) {
        return;
      }
      setPendingTap({ reelId, key });
    },
    [],
  );

  useEffect(() => {
    try {
      queueNotificationResponse(Notifications.getLastNotificationResponse());
    } catch {
      // Ignore if native module has no cached response in Expo Go.
    }

    const subscription = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        queueNotificationResponse(response);
      },
    );

    return () => {
      subscription.remove();
    };
  }, [queueNotificationResponse]);

  useEffect(() => {
    queueNotificationResponse(lastNotificationResponse);
  }, [lastNotificationResponse, queueNotificationResponse]);

  useEffect(() => {
    if (isBootstrapping || !user || !pendingTap || appState !== "active") {
      return;
    }

    let cancelled = false;
    let intervalId: ReturnType<typeof setInterval> | null = null;
    let settleTimerId: ReturnType<typeof setTimeout> | null = null;

    // Wait for Android Activity resume to finish before pushing a native stack screen
    // (prevents IllegalStateException after onSaveInstanceState in react-native-screens).
    const frameId = requestAnimationFrame(() => {
      settleTimerId = setTimeout(() => {
        if (cancelled) return;

        let attempts = 0;
        const tryNavigate = () => {
          if (cancelled) return true;
          if (handledResponseKeyRef.current === pendingTap.key) {
            setPendingTap(null);
            return true;
          }
          if (navigateToReelFromNotification(pendingTap.reelId)) {
            handledResponseKeyRef.current = pendingTap.key;
            setPendingTap(null);
            return true;
          }
          return false;
        };

        if (tryNavigate()) return;

        intervalId = setInterval(() => {
          attempts += 1;
          if (tryNavigate() || attempts >= 20) {
            if (intervalId) {
              clearInterval(intervalId);
              intervalId = null;
            }
          }
        }, 75);
      }, 400);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(frameId);
      if (settleTimerId) clearTimeout(settleTimerId);
      if (intervalId) clearInterval(intervalId);
    };
  }, [isBootstrapping, user, pendingTap, appState]);

  if (isBootstrapping) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.accentPrimary} />
      </View>
    );
  }

  if (!user) {
    return authMode === "login" ? (
      <LoginScreen onNavigateToRegister={() => setAuthMode("register")} />
    ) : (
      <RegisterScreen onNavigateToLogin={() => setAuthMode("login")} />
    );
  }

  return (
    <>
      <Stack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: colors.bgCanvas,
          },
          headerTintColor: colors.textPrimary,
          contentStyle: {
            backgroundColor: colors.bgCanvas,
          },
        }}
      >
        <Stack.Screen
          name="MainTabs"
          component={MainTabs}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="ReelDetail"
          component={ReelDetailScreen}
          options={{ title: "Reel Details" }}
        />
        <Stack.Screen
          name="CollectionDetail"
          component={CollectionDetailScreen}
          options={({ route }) => ({ title: route.params.collection.name })}
        />
      </Stack.Navigator>

      <SaveReelModal
        visible={pendingShare !== null}
        initialUrl={pendingShare?.url}
        initialCaption={pendingShare?.caption}
        onClose={handleCloseShareModal}
        onSaved={handleSavedSharedReel}
      />
    </>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    backgroundColor: colors.bgCanvas,
    justifyContent: "center",
    alignItems: "center",
  },
});
