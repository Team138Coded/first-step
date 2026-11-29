"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { tasks } from "@/data";
import { act, openToday, type TodayAction, type TodayState } from "@/lib/engine/today";
import { persisted } from "./persisted";
import { currentSettings } from "./settings";

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Trust boundary: localStorage can hold anything. Check the shape before using it. */
function isTodayState(v: unknown): v is TodayState {
  return (
    isRecord(v) &&
    v.version === 1 &&
    typeof v.day === "string" &&
    (v.current === undefined || (isRecord(v.current) && typeof v.current.taskId === "string" && typeof v.current.stepId === "string")) &&
    isRecord(v.done) &&
    Array.isArray(v.finishedToday) &&
    isRecord(v.steady) &&
    isRecord(v.skips) &&
    isRecord(v.lastStarted)
  );
}

const store = persisted("first-step-today", isTodayState);

/** Today's date in the person's own time zone, as YYYY-MM-DD. */
export function localDay(date = new Date()): string {
  return date.toLocaleDateString("en-CA");
}

/**
 * Today's state and a dispatch. Returns undefined during server render and the
 * first client render; the saved state (or a first step) arrives right after.
 */
export function useToday(): [TodayState | undefined, (action: TodayAction) => TodayState | undefined] {
  const state = useSyncExternalStore(store.subscribe, store.get, () => undefined);

  useEffect(() => {
    const opened = openToday(store.get(), tasks, localDay(), currentSettings().weights);
    if (opened !== store.get()) store.set(opened);
  }, []);

  const dispatch = useCallback((action: TodayAction) => {
    const current = store.get();
    if (!current) return undefined;
    const next = act(current, action, tasks, localDay(), currentSettings().weights);
    store.set(next);
    return next;
  }, []);

  return [state, dispatch];
}

/** Today's saved state, read only: for the caregiver view, which must never change the person's day. */
export function useTodaySnapshot(): TodayState | undefined {
  return useSyncExternalStore(store.subscribe, store.get, () => undefined);
}
