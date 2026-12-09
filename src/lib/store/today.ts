"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { act, openToday, type TodayAction, type TodayState, type TodayStateV1 } from "@/lib/engine/today";
import { allTasks } from "./library";
import { persisted } from "./persisted";
import { currentSettings } from "./settings";

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Trust boundary: localStorage can hold anything. Check the shape before using it. */
function isTodayState(v: unknown): v is TodayState | TodayStateV1 {
  if (!isRecord(v) || typeof v.day !== "string" || !isRecord(v.lastStarted)) return false;
  if (v.version === 1) return true; // openToday keeps its history and starts the rest fresh
  return (
    v.version === 2 &&
    (v.current === undefined || (isRecord(v.current) && typeof v.current.taskId === "string" && typeof v.current.stepId === "string")) &&
    isRecord(v.done) &&
    Array.isArray(v.finishedToday) &&
    [v.mvt, v.splits, v.decay, v.skips, v.outcomes, v.hours, v.practice].every(isRecord)
  );
}

const store = persisted("first-step-today", isTodayState);
/** The current-shape state; an old save reads as not-yet-loaded until openToday migrates it. */
const current = (): TodayState | undefined => {
  const v = store.get();
  return v?.version === 2 ? v : undefined;
};

const clock = () => ({ now: Date.now(), hour: new Date().getHours() });

/** Today's date in the person's own time zone, as YYYY-MM-DD. */
export function localDay(date = new Date()): string {
  return date.toLocaleDateString("en-CA");
}

/**
 * Today's state and a dispatch. Returns undefined during server render and the
 * first client render; the saved state (or a first step) arrives right after.
 */
export function useToday(): [TodayState | undefined, (action: TodayAction) => TodayState | undefined] {
  const state = useSyncExternalStore(store.subscribe, current, () => undefined);

  useEffect(() => {
    const opened = openToday(store.get(), allTasks(), localDay(), currentSettings().weights, clock());
    if (opened !== store.get()) store.set(opened);
  }, []);

  const dispatch = useCallback((action: TodayAction) => {
    const now = current();
    if (!now) return undefined;
    const next = act(now, action, allTasks(), localDay(), currentSettings().weights, clock());
    store.set(next);
    return next;
  }, []);

  return [state, dispatch];
}

/** Today's saved state, read only: for the caregiver view, which must never change the person's day. */
export function useTodaySnapshot(): TodayState | undefined {
  return useSyncExternalStore(store.subscribe, current, () => undefined);
}
