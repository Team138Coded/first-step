"use client";

import { useCallback, useSyncExternalStore } from "react";
import { baselineBank } from "@/data";
import { FRESH_BASELINE, baselineAct, type BaselineAction, type BaselineState } from "@/lib/engine/baseline";
import { persisted } from "./persisted";

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Trust boundary: localStorage can hold anything. Answers must have the right shape. An older version starts fresh. */
function isBaselineState(v: unknown): v is BaselineState {
  return (
    isRecord(v) &&
    v.version === 2 &&
    typeof v.started === "boolean" &&
    typeof v.resting === "boolean" &&
    typeof v.onBreak === "boolean" &&
    Array.isArray(v.answers) &&
    v.answers.every(
      (a) =>
        isRecord(a) &&
        typeof a.itemId === "string" &&
        (a.choice === "notSure" || (Number.isInteger(a.choice) && (a.choice as number) >= 0)) &&
        (a.by === "voice" || a.by === "hand") &&
        typeof a.heardAgain === "boolean",
    )
  );
}

const store = persisted("first-step-baseline", isBaselineState);
const read = () => store.get() ?? FRESH_BASELINE;

/** The baseline's saved place, or undefined during server render. Saved after every action. */
export function useBaseline(): [BaselineState | undefined, (action: BaselineAction) => BaselineState] {
  const state = useSyncExternalStore(store.subscribe, read, () => undefined);
  const act = useCallback((action: BaselineAction) => {
    const next = baselineAct(read(), action, baselineBank);
    store.set(next);
    return next;
  }, []);
  return [state, act];
}

/** For the rare change that isn't an action, like opening on the break screen when someone comes back. */
export function replaceBaseline(next: BaselineState): void {
  store.set(next);
}
