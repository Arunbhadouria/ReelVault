import { createNavigationContainerRef } from "@react-navigation/native";
import type { ReelRecord } from "../types/reel.types";
import type { RootStackParamList } from "./types";

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

/**
 * Navigates directly to a ReelDetail screen from outside a screen component
 * (such as when tapping a notification or saving an Android Share Intent Reel).
 * Returns true if navigation was dispatched.
 */
export function navigateToReelDetail(
  reelId: string,
  initialReel?: ReelRecord,
): boolean {
  if (!navigationRef.isReady()) {
    return false;
  }

  navigationRef.navigate(
    "ReelDetail",
    initialReel ? { reelId, initialReel } : { reelId },
  );
  return true;
}

export const navigateToReelFromNotification = navigateToReelDetail;
