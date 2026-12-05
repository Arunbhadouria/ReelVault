import type { CollectionRecord, ReelRecord } from "../types/reel.types";

export type MainTabParamList = {
  Home: undefined;
  Feed: undefined;
  Library: undefined;
  Collections: undefined;
  Settings: undefined;
};

export type RootStackParamList = {
  MainTabs: undefined;
  ReelDetail: {
    reelId: string;
    initialReel?: ReelRecord;
  };
  CollectionDetail: {
    collection: CollectionRecord;
  };
};
