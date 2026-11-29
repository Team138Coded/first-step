"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { FormatCounts, Mastery } from "@/lib/engine/recommend";
import type { Format, Lesson, Level } from "@/lib/engine/types";
import { isFormat, isLesson, isLevel } from "@/lib/lesson";
import { persisted } from "./persisted";

export type CachedLesson = { lesson: Lesson; level: Level; format: Format };

export type LearnState = {
  version: 1;
  warmupDone: boolean;
  mastery: Mastery; // hidden knowing, never shown to the learner
  formats: FormatCounts;
  nextTopic?: string; // a new door the person said yes to
  lessons: Record<string, CachedLesson>; // lessons Claude wrote, kept for next time
};

export const FRESH_LEARN: LearnState = { version: 1, warmupDone: false, mastery: {}, formats: {}, lessons: {} };

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const numbersOnly = (v: Record<string, unknown>): Record<string, number> =>
  Object.fromEntries(Object.entries(v).filter((e): e is [string, number] => typeof e[1] === "number" && e[1] >= 0 && e[1] <= 1e6));

/** Trust boundary: keep what has the right shape, drop the rest. */
function isLearnState(v: unknown): v is LearnState {
  return isRecord(v) && v.version === 1 && typeof v.warmupDone === "boolean" && isRecord(v.mastery) && isRecord(v.formats) && isRecord(v.lessons);
}

const store = persisted("first-step-learn", isLearnState);

let cached: { saved: LearnState | undefined; clean: LearnState } | undefined;

function snapshot(): LearnState {
  const saved = store.get();
  if (cached && cached.saved === saved) return cached.clean;
  const clean: LearnState = saved
    ? {
        ...saved,
        mastery: numbersOnly(saved.mastery),
        formats: numbersOnly(saved.formats),
        lessons: Object.fromEntries(
          Object.entries(saved.lessons).filter(
            ([, c]) => isRecord(c) && isLesson(c.lesson) && isLevel(c.level) && isFormat(c.format),
          ),
        ) as Record<string, CachedLesson>,
      }
    : FRESH_LEARN;
  cached = { saved, clean };
  return clean;
}

export const lessonKey = (topicId: string, level: Level, format: Format) => `${topicId}/${level}/${format}`;

/** Learn's saved state, or undefined during server render and the first client render. */
export function useLearn(): [LearnState | undefined, (change: (s: LearnState) => LearnState) => void] {
  const state = useSyncExternalStore(store.subscribe, snapshot, () => undefined);
  const update = useCallback((change: (s: LearnState) => LearnState) => store.set(change(snapshot())), []);
  return [state, update];
}
