import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import {
  colors,
  getCategoryTileStyle,
  radii,
} from "../theme/tokens";

interface ReelTileProps {
  thumbnailUrl: string | null;
  categoryName?: string;
  size?: number;
  borderRadius?: number;
  /** Shows a YouTube Music-style crisp white circular Play button in the center */
  showPlayBadge?: boolean;
}

/**
 * Renders the Reel's thumbnail image when available and valid, or falls back
 * seamlessly to a category-colored tile with a crisp Reel play icon.
 */
export function ReelTile({
  thumbnailUrl,
  categoryName,
  size = 56,
  borderRadius = radii.tile,
  showPlayBadge = false,
}: ReelTileProps) {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [thumbnailUrl]);

  const palette = getCategoryTileStyle(categoryName);
  const hasValidImage = Boolean(thumbnailUrl && !imageFailed);
  const iconSize = Math.max(16, Math.round(size * 0.34));
  const badgeSize = Math.max(32, Math.round(size * 0.36));

  return (
    <View
      style={[
        styles.wrapper,
        {
          width: size,
          height: size,
          borderRadius,
          backgroundColor: hasValidImage ? colors.bgSurface : palette.bg,
        },
      ]}
    >
      {hasValidImage ? (
        <Image
          source={{ uri: thumbnailUrl! }}
          style={styles.image}
          resizeMode="cover"
          onError={() => setImageFailed(true)}
        />
      ) : !showPlayBadge ? (
        <View style={styles.iconCircle}>
          <Ionicons
            name="play"
            size={iconSize}
            color={palette.accent}
            style={styles.playOffset}
          />
        </View>
      ) : null}

      {showPlayBadge && (
        <View
          style={[
            styles.playOverlayBadge,
            {
              width: badgeSize,
              height: badgeSize,
              borderRadius: badgeSize / 2,
            },
          ]}
        >
          <Ionicons
            name="play"
            size={Math.round(badgeSize * 0.48)}
            color={colors.bgCanvas}
            style={styles.playOffset}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
  },
  image: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: "100%",
    height: "100%",
  },
  iconCircle: {
    width: "58%",
    height: "58%",
    borderRadius: radii.pill,
    backgroundColor: "rgba(0, 0, 0, 0.28)",
    justifyContent: "center",
    alignItems: "center",
  },
  playOverlayBadge: {
    backgroundColor: "rgba(255, 255, 255, 0.92)",
    justifyContent: "center",
    alignItems: "center",
    elevation: 3,
  },
  playOffset: {
    marginLeft: 2,
  },
});
