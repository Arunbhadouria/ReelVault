import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { WebView } from "react-native-webview";
import type { RediscoveryFeedItem } from "../features/rediscovery/rediscovery.service";
import { colors, radii, spacing, touchTarget, typography } from "../theme/tokens";
import {
  buildInstagramEmbedUrl,
  extractReelShortcode,
  type ReelRecord,
} from "../types/reel.types";
import { ReelTile } from "./ReelTile";

interface FeedReelCardProps {
  item: RediscoveryFeedItem;
  height: number;
  isActive: boolean;
  onComplete: (reelId: string) => void;
  onDismiss: (reelId: string) => void;
  onOpenDetails: (reel: ReelRecord) => void;
  onOpenInstagram: (reel: ReelRecord) => void;
}

const PRE_PAINT_DARK_JS = `
  (function() {
    var style = document.createElement('style');
    style.id = 'rv-pre-dark';
    style.textContent = 'html, body { background: #030303 !important; margin: 0 !important; padding: 0 !important; overflow: hidden !important; }';
    (document.head || document.documentElement).appendChild(style);
  })();
  true;
`;

/**
 * Dynamically locates the <video> stage inside Instagram's /embed/ DOM
 * (keeping play/audio controls intact while covering the white channel header
 * and social footer) and notifies React Native once ready.
 */
const ISOLATE_REEL_STAGE_JS = `
  (function() {
    var chromePattern = /view profile|view more on instagram|add a comment|likes/i;
    var readySent = false;

    function applyIsolation() {
      var existing = document.getElementById('rv-stage-style');
      if (!existing) {
        existing = document.createElement('style');
        existing.id = 'rv-stage-style';
        existing.textContent = [
          'html, body { background: #030303 !important; margin: 0 !important; padding: 0 !important; width: 100vw !important; height: 100vh !important; overflow: hidden !important; }',
          '.Header, .Footer, .SocialProof, .Feedback, .Caption, .EmbedSettings, header, footer, a[href*="instagram.com"] { display: none !important; }',
          '.rv-isolated-stage { position: fixed !important; inset: 0 !important; width: 100vw !important; height: 100vh !important; max-width: none !important; max-height: none !important; margin: 0 !important; padding: 0 !important; background: #030303 !important; z-index: 9999 !important; overflow: hidden !important; }',
          '.rv-isolated-fill { position: fixed !important; inset: 0 !important; width: 100vw !important; height: 100vh !important; max-width: none !important; max-height: none !important; min-height: 100vh !important; padding: 0 !important; margin: 0 !important; aspect-ratio: auto !important; background: #030303 !important; }',
          '.rv-isolated-stage img { display: none !important; }',
          '.rv-isolated-stage video { position: fixed !important; inset: 0 !important; width: 100vw !important; height: 100vh !important; max-width: 100vw !important; max-height: 100vh !important; object-fit: contain !important; background: #030303 !important; z-index: 1 !important; }'
        ].join('\\n');
        (document.head || document.documentElement).appendChild(existing);
      }

      var video = document.querySelector('video');
      if (!video) return false;

      var stage = video.parentElement;
      while (stage && stage.parentElement && stage.parentElement !== document.body) {
        var parentText = (stage.parentElement.innerText || '');
        if (chromePattern.test(parentText)) {
          break;
        }
        stage = stage.parentElement;
      }

      if (stage) {
        stage.classList.add('rv-isolated-stage');
        var cursor = video.parentElement;
        while (cursor && cursor !== stage) {
          cursor.classList.add('rv-isolated-fill');
          cursor = cursor.parentElement;
        }
        // Hide any settings/embed-info icon buttons inside the stage while keeping play/audio controls
        var buttons = stage.querySelectorAll('a, [aria-label*="More" i], [aria-label*="Setting" i], [aria-label*="Info" i]');
        for (var i = 0; i < buttons.length; i++) {
          buttons[i].style.display = 'none';
        }
      }

      if (!readySent && window.ReactNativeWebView) {
        readySent = true;
        window.ReactNativeWebView.postMessage('STAGE_READY');
      }
      return true;
    }

    if (!applyIsolation()) {
      var observer = new MutationObserver(function() {
        if (applyIsolation()) {
          observer.disconnect();
        }
      });
      observer.observe(document.documentElement, { childList: true, subtree: true });
      setTimeout(function() {
        applyIsolation();
        if (!readySent && window.ReactNativeWebView) {
          readySent = true;
          window.ReactNativeWebView.postMessage('STAGE_READY');
        }
      }, 1800);
    }
  })();
  true;
`;

/**
 * Full-screen vertical Feed card rendering an isolated dark Instagram embed
 * when visible, and a lightweight preview tile when off-screen.
 */
export const FeedReelCard = React.memo(function FeedReelCard({
  item,
  height,
  isActive,
  onComplete,
  onDismiss,
  onOpenDetails,
  onOpenInstagram,
}: FeedReelCardProps) {
  const { reel, score, reason } = item;
  const [webLoading, setWebLoading] = useState(true);
  const [webError, setWebError] = useState(false);
  const fallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setWebLoading(true);
    setWebError(false);

    return () => {
      if (fallbackTimerRef.current) {
        clearTimeout(fallbackTimerRef.current);
      }
    };
  }, [isActive, reel.id]);

  const title =
    reel.caption?.trim() ||
    `Instagram Reel · ${extractReelShortcode(reel.normalizedUrl)}`;
  const embedUrl = buildInstagramEmbedUrl(reel.normalizedUrl);

  return (
    <View style={[styles.container, { height }]}>
      {isActive && !webError ? (
        <View style={styles.playerWrapper}>
          <WebView
            source={{ uri: embedUrl }}
            style={styles.webview}
            javaScriptEnabled
            domStorageEnabled
            allowsInlineMediaPlayback
            mediaPlaybackRequiresUserAction={false}
            injectedJavaScriptBeforeContentLoaded={PRE_PAINT_DARK_JS}
            injectedJavaScript={ISOLATE_REEL_STAGE_JS}
            onMessage={(event) => {
              if (event.nativeEvent.data === "STAGE_READY") {
                setWebLoading(false);
              }
            }}
            onLoadStart={() => setWebLoading(true)}
            onLoadEnd={() => {
              fallbackTimerRef.current = setTimeout(() => {
                setWebLoading(false);
              }, 1200);
            }}
            onError={() => {
              setWebLoading(false);
              setWebError(true);
            }}
            onHttpError={(syntheticEvent) => {
              if (syntheticEvent.nativeEvent.statusCode >= 400) {
                setWebLoading(false);
                setWebError(true);
              }
            }}
          />
          {webLoading && (
            <View style={styles.loadingOverlay} pointerEvents="none">
              <ActivityIndicator size="large" color={colors.accentPrimary} />
              <Text style={styles.loadingText}>Loading Reel...</Text>
            </View>
          )}
        </View>
      ) : (
        <View style={styles.fallbackCenter}>
          <ReelTile
            thumbnailUrl={reel.thumbnailUrl}
            categoryName={reel.categories?.[0]?.name}
            size={128}
            borderRadius={radii.card}
            showPlayBadge
          />
          {webError ? (
            <View style={styles.embedFallbackBox}>
              <Text style={styles.fallbackTitle}>
                Embed unavailable for this Reel
              </Text>
              <Pressable
                style={styles.fallbackButton}
                onPress={() => onOpenInstagram(reel)}
                accessibilityRole="button"
              >
                <Ionicons
                  name="open-outline"
                  size={16}
                  color={colors.textPrimary}
                />
                <Text style={styles.fallbackButtonText}>
                  Watch on Instagram
                </Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      )}

      <LinearGradient
        colors={["transparent", "rgba(3, 3, 3, 0.78)", "rgba(3, 3, 3, 0.96)"]}
        style={styles.bottomGradient}
        pointerEvents="none"
      />

      <View style={styles.bottomRow} pointerEvents="box-none">
        <Pressable
          style={styles.captionBlock}
          onPress={() => onOpenDetails(reel)}
          accessibilityRole="button"
        >
          <View style={styles.priorityBadge}>
            <Ionicons name="sparkles" size={12} color={colors.accentPrimary} />
            <Text style={styles.priorityText}>
              {reason} · Priority {score}
            </Text>
          </View>
          <Text style={styles.captionTitle} numberOfLines={2}>
            {title}
          </Text>
        </Pressable>

        <View style={styles.actionsColumn}>
          <Pressable
            style={styles.actionItem}
            onPress={() => onComplete(reel.id)}
            accessibilityLabel="Mark completed"
            accessibilityRole="button"
          >
            <View style={[styles.actionCircle, styles.doneCircle]}>
              <Ionicons
                name="checkmark"
                size={22}
                color={colors.successText}
              />
            </View>
            <Text style={styles.actionLabel}>Done</Text>
          </Pressable>

          <Pressable
            style={styles.actionItem}
            onPress={() => onOpenDetails(reel)}
            accessibilityLabel="Notes and tags"
            accessibilityRole="button"
          >
            <View style={styles.actionCircle}>
              <Ionicons
                name="document-text-outline"
                size={20}
                color={colors.textPrimary}
              />
            </View>
            <Text style={styles.actionLabel}>Notes</Text>
          </Pressable>

          <Pressable
            style={styles.actionItem}
            onPress={() => onDismiss(reel.id)}
            accessibilityLabel="Dismiss from feed"
            accessibilityRole="button"
          >
            <View style={styles.actionCircle}>
              <Ionicons
                name="close"
                size={22}
                color={colors.textPrimary}
              />
            </View>
            <Text style={styles.actionLabel}>Skip</Text>
          </Pressable>

          <Pressable
            style={styles.actionItem}
            onPress={() => onOpenInstagram(reel)}
            accessibilityLabel="Open in Instagram"
            accessibilityRole="button"
          >
            <View style={styles.actionCircle}>
              <Ionicons
                name="open-outline"
                size={20}
                color={colors.textPrimary}
              />
            </View>
            <Text style={styles.actionLabel}>Insta</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    width: "100%",
    backgroundColor: colors.bgCanvas,
    position: "relative",
    overflow: "hidden",
  },
  playerWrapper: {
    flex: 1,
    backgroundColor: colors.bgCanvas,
  },
  webview: {
    flex: 1,
    backgroundColor: colors.bgCanvas,
  },
  loadingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.bgCanvas,
    justifyContent: "center",
    alignItems: "center",
    gap: spacing.sm,
  },
  loadingText: {
    ...typography.label,
    color: colors.textSecondary,
  },
  fallbackCenter: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: spacing.lg,
    paddingHorizontal: spacing.xl,
  },
  embedFallbackBox: {
    alignItems: "center",
    gap: spacing.md,
  },
  fallbackTitle: {
    ...typography.title,
    color: colors.textSecondary,
  },
  fallbackButton: {
    flexDirection: "row",
    gap: spacing.sm,
    minHeight: touchTarget.minSize,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.pill,
    backgroundColor: colors.accentPrimary,
    justifyContent: "center",
    alignItems: "center",
  },
  fallbackButtonText: {
    ...typography.title,
    color: colors.textPrimary,
    fontWeight: "600",
  },
  bottomGradient: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 220,
  },
  bottomRow: {
    position: "absolute",
    left: spacing.lg,
    right: spacing.md,
    bottom: spacing.lg,
    flexDirection: "row",
    alignItems: "flex-end",
    gap: spacing.md,
  },
  captionBlock: {
    flex: 1,
    gap: spacing.xs,
    paddingBottom: spacing.xs,
  },
  priorityBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    alignSelf: "flex-start",
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.sm,
  },
  priorityText: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  captionTitle: {
    ...typography.headline,
    color: colors.textPrimary,
  },
  actionsColumn: {
    gap: spacing.md,
    alignItems: "center",
  },
  actionItem: {
    alignItems: "center",
    gap: 2,
    minWidth: touchTarget.minSize,
  },
  actionCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(20, 20, 20, 0.85)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.16)",
    justifyContent: "center",
    alignItems: "center",
  },
  doneCircle: {
    borderColor: "rgba(74, 222, 128, 0.45)",
  },
  actionLabel: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "500",
    color: colors.textPrimary,
  },
});
