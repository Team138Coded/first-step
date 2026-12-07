import { CONFIG } from "./config.ts";
import { daysBetween } from "./dates.ts";

const C = CONFIG.mvt;

/**
 * Streak-based MVT state for one (person, task type) (ALGORITHMS.md section 5).
 * `level` is 1-based: ladder entry L_level. Level 1 is always available.
 */
export type MvtState = {
  level: number;
  sigma: number; // successes in a row, at most one per day
  fails: number; // failed starts in a row
  lastSuccess?: string; // ISO day
  lastReset?: string; // ISO day of the last kind reset, so one quiet spell resets once
};
export const FRESH_MVT: MvtState = { level: 1, sigma: 0, fails: 0 };

const clamp = (l: number, m: number) => Math.min(Math.max(l, 1), Math.max(1, m));
const kindReset = (s: MvtState, day: string, m: number): MvtState => ({
  ...s,
  level: clamp(s.level - 1, m),
  sigma: 0,
  fails: 0,
  lastReset: day,
});

/** The person finished the entry step. Moves in one level after N_up days in a row. O(1). */
export function mvtSuccess(s: MvtState, day: string, m: number): MvtState {
  if (s.lastSuccess === day) return { ...s, fails: 0 }; // one success per day counts
  const sigma = s.sigma + 1;
  const up = sigma >= C.up;
  return { ...s, level: clamp(up ? s.level + 1 : s.level, m), sigma: up ? 0 : sigma, fails: 0, lastSuccess: day };
}

/** A failed start of the entry step. N_down in a row moves the entry back one level. O(1). */
export function mvtFail(s: MvtState, day: string, m: number): MvtState {
  const fails = s.fails + 1;
  return fails >= C.down ? kindReset(s, day, m) : { ...s, fails };
}

/** Opening the task: more than W days since the last success (or reset) moves it back one level. O(1). */
export function mvtOpen(s: MvtState, day: string, m: number): MvtState {
  const since = [s.lastSuccess, s.lastReset].filter((d): d is string => !!d).sort().at(-1);
  return since && daysBetween(since, day) > C.windowDays ? kindReset(s, day, m) : { ...s, level: clamp(s.level, m) };
}
