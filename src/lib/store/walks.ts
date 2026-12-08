"use client";

import { useCallback, useSyncExternalStore } from "react";
import { curriculumFor } from "@/data";
import { freshWalk, walkAct, type WalkAction, type WalkState } from "@/lib/engine/walk";
import { persisted } from "./persisted";

/** Wren's Welcome Walk for each subject that has one, saved after every answer so it can be left and picked up. */
export type Walks = { version: 1; walks: Record<string, WalkState> };

const EMPTY: Walks = { version: 1, walks: {} };

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isCount = (v: unknown) => Number.isInteger(v) && (v as number) >= 0;
const isFlag = (v: unknown) => typeof v === "boolean";

/** Trust boundary: localStorage can hold anything. A walk in the wrong shape is dropped and starts again. */
function isWalk(v: unknown): v is WalkState {
  return (
    isRecord(v) &&
    v.version === 1 &&
    isFlag(v.started) &&
    isRecord(v.knowledge) &&
    Object.values(v.knowledge).every((k) => k === "known" || k === "unknown" || k === "unresolved") &&
    isRecord(v.answers) &&
    Object.values(v.answers).every((a) => Array.isArray(a) && a.every(isFlag)) &&
    (v.current === null || typeof v.current === "string") &&
    isCount(v.asked) &&
    isCount(v.sinceRest) &&
    isFlag(v.resting) &&
    isFlag(v.finished)
  );
}

const isWalks = (v: unknown): v is Walks => isRecord(v) && v.version === 1 && isRecord(v.walks) && Object.values(v.walks).every(isWalk);

const store = persisted("first-step-walks", isWalks);
const read = () => store.get() ?? EMPTY;

/** One subject's walk (a fresh one if none is saved), or undefined during server render. */
export function useWalk(subjectId: string) {
  const walks = useSyncExternalStore(store.subscribe, read, () => undefined);
  const subject = curriculumFor(subjectId);
  const walk = walks && subject ? (walks.walks[subjectId] ?? freshWalk(subject)) : undefined;

  const act = useCallback(
    (action: WalkAction) => {
      const now = read();
      const subject = curriculumFor(subjectId);
      if (!subject) return;
      store.set({ ...now, walks: { ...now.walks, [subjectId]: walkAct(now.walks[subjectId] ?? freshWalk(subject), action, subject) } });
    },
    [subjectId],
  );

  return [walk, act] as const;
}
