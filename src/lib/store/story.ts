"use client";

import { useCallback, useSyncExternalStore } from "react";
import { MOMENTS } from "@/data/story";
import { FRESH_STORY, type StoryLog } from "@/lib/engine/story";
import { persisted } from "./persisted";

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Trust boundary: keep what has the right shape, drop the rest. */
function isStoryLog(v: unknown): v is StoryLog {
  return isRecord(v) && v.version === 1 && isRecord(v.seen) && isRecord(v.levels) && typeof v.firstHop === "boolean" && (v.showing === undefined || (typeof v.showing === "string" && v.showing in MOMENTS)) &&
    (v.checkins === undefined || (isRecord(v.checkins) && typeof v.checkins.day === "string" && Array.isArray(v.checkins.shown) && v.checkins.shown.every((m) => typeof m === "number"))) &&
    (v.branches === undefined || (Array.isArray(v.branches) && v.branches.every((b) => typeof b === "string")))
}

const store = persisted("first-step-story", isStoryLog);
const snapshot = () => store.get() ?? FRESH_STORY;

/** Which story moments have been seen, or undefined during server render. */
export function useStory(): [StoryLog | undefined, (change: (s: StoryLog) => StoryLog) => void] {
  const state = useSyncExternalStore(store.subscribe, snapshot, () => undefined);
  const update = useCallback((change: (s: StoryLog) => StoryLog) => store.set(change(snapshot())), []);
  return [state, update];
}
