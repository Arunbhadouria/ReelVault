import { Ionicons } from "@expo/vector-icons";
import type { RouteProp } from "@react-navigation/native";
import {
  useFocusEffect,
  useNavigation,
  useRoute,
} from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { AmbientHeaderGlow } from "../components/AmbientHeaderGlow";
import { ReelRow } from "../components/ReelRow";
import { deleteCollection } from "../features/collections/collections.service";
import { fetchReels } from "../features/reels/reels.service";
import type { RootStackParamList } from "../navigation/types";
import { ApiError } from "../services/apiClient";
import { colors, radii, spacing, touchTarget, typography } from "../theme/tokens";
import type { ReelRecord } from "../types/reel.types";

export function CollectionDetailScreen() {
  const route =
    useRoute<RouteProp<RootStackParamList, "CollectionDetail">>();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { collection } = route.params;

  const [reels, setReels] = useState<ReelRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadCollectionReels = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetchReels({
        collectionId: collection.id,
        limit: 50,
      });
      setReels(res.items);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Could not load Reels in this collection.",
      );
    } finally {
      setLoading(false);
    }
  }, [collection.id]);

  useFocusEffect(
    useCallback(() => {
      void loadCollectionReels();
    }, [loadCollectionReels]),
  );

  function confirmDeleteCollection() {
    Alert.alert(
      `Delete "${collection.name}"?`,
      "Your Reels stay safe in Library; only this collection group is removed.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            void deleteCollection(collection.id)
              .then(() => navigation.goBack())
              .catch((error: unknown) => {
                setErrorMessage(
                  error instanceof ApiError
                    ? error.message
                    : "Could not delete collection.",
                );
              });
          },
        },
      ],
    );
  }

  return (
    <View style={styles.container}>
      <AmbientHeaderGlow />
      <View style={styles.banner}>
        <View style={styles.bannerText}>
          <Text style={styles.title}>{collection.name}</Text>
          {collection.description ? (
            <Text style={styles.description}>{collection.description}</Text>
          ) : null}
        </View>
        <Pressable
          style={styles.deleteBtn}
          onPress={confirmDeleteCollection}
          accessibilityLabel="Delete collection"
          accessibilityRole="button"
        >
          <Ionicons name="trash-outline" size={20} color={colors.errorText} />
        </Pressable>
      </View>

      {errorMessage !== null && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      )}

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.accentPrimary} />
        </View>
      ) : (
        <FlatList
          data={reels}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ReelRow
              reel={item}
              onPress={(r) =>
                navigation.navigate("ReelDetail", {
                  reelId: r.id,
                  initialReel: r,
                })
              }
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>No Reels in this collection</Text>
              <Text style={styles.emptySubtitle}>
                Open any Reel in Library and tag it with &quot;{collection.name}&quot;.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgCanvas,
  },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  bannerText: {
    flex: 1,
    gap: spacing.xs,
  },
  title: {
    ...typography.headline,
    color: colors.textPrimary,
  },
  description: {
    ...typography.body,
    color: colors.textSecondary,
  },
  deleteBtn: {
    minWidth: touchTarget.minSize,
    minHeight: touchTarget.minSize,
    justifyContent: "center",
    alignItems: "center",
  },
  errorBox: {
    margin: spacing.lg,
    padding: spacing.md,
    backgroundColor: colors.errorBg,
    borderRadius: radii.sm,
  },
  errorText: {
    ...typography.body,
    color: colors.errorText,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyBox: {
    padding: spacing.xl,
    alignItems: "center",
    gap: spacing.sm,
  },
  emptyTitle: {
    ...typography.headline,
    color: colors.textPrimary,
  },
  emptySubtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: "center",
  },
});
