import { createNativeStackNavigator } from "@react-navigation/native-stack";
import React, { useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { CollectionDetailScreen } from "../screens/CollectionDetailScreen";
import { LoginScreen } from "../screens/LoginScreen";
import { ReelDetailScreen } from "../screens/ReelDetailScreen";
import { RegisterScreen } from "../screens/RegisterScreen";
import { useAuth } from "../store/AuthContext";
import { colors } from "../theme/tokens";
import { MainTabs } from "./MainTabs";
import type { RootStackParamList } from "./types";

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  const { user, isBootstrapping } = useAuth();
  const [authMode, setAuthMode] = useState<"login" | "register">("login");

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
