import { DarkTheme, NavigationContainer } from "@react-navigation/native";
import { ShareIntentProvider } from "expo-share-intent";
import { StatusBar } from "expo-status-bar";
import React from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { navigationRef } from "./src/navigation/navigationRef";
import { RootNavigator } from "./src/navigation/RootNavigator";
import { configureNotificationHandler } from "./src/services/notifications.service";
import { AuthProvider } from "./src/store/AuthContext";
import { colors } from "./src/theme/tokens";

configureNotificationHandler();

const reelVaultNavTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: colors.accentPrimary,
    background: colors.bgCanvas,
    card: colors.bgElevated,
    text: colors.textPrimary,
    border: colors.borderSubtle,
    notification: colors.accentPrimary,
  },
};

export default function App() {
  return (
    <SafeAreaProvider>
      <ShareIntentProvider>
        <AuthProvider>
          <NavigationContainer ref={navigationRef} theme={reelVaultNavTheme}>
            <StatusBar style="light" />
            <RootNavigator />
          </NavigationContainer>
        </AuthProvider>
      </ShareIntentProvider>
    </SafeAreaProvider>
  );
}
