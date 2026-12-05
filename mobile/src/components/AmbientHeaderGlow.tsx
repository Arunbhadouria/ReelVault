import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { StyleSheet } from "react-native";
import { colors } from "../theme/tokens";

/**
 * Shared YouTube Music-inspired ambient top gradient fading smoothly
 * into the #030303 OLED background canvas.
 */
export function AmbientHeaderGlow() {
  return (
    <LinearGradient
      colors={[
        "rgba(32, 92, 112, 0.48)",
        "rgba(110, 26, 54, 0.22)",
        colors.bgCanvas,
      ]}
      locations={[0, 0.45, 1]}
      style={styles.glow}
      pointerEvents="none"
    />
  );
}

const styles = StyleSheet.create({
  glow: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 250,
  },
});
