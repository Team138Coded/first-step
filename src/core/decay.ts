import { CONFIG } from "./config.ts";
import type { DagNode } from "./dag.ts";

const C = CONFIG.decay;
const DAY_MS = 86_400_000;
const lambda = Math.LN2 / (C.halfLifeDays * DAY_MS);

/** Decayed failure score of one step (ALGORITHMS.md section 4). */
export type DecayState = { D: number; at: number; wins: number };
export const FRESH_DECAY: DecayState = { D: 0, at: 0, wins: 0 };

/** A failed start (timeout, "not now", "make it smaller"): D <- D e^(-lambda dt) + 1. O(1). */
export function onFailedStart(s: DecayState, now: number): DecayState {
  return { D: s.D * Math.exp(-lambda * Math.max(0, now - s.at)) + 1, at: now, wins: 0 };
}

/** A success: D <- D rho, and one more success in a row. O(1). */
export function onSuccess(s: DecayState, now: number): DecayState {
  return { D: s.D * C.rho, at: now, wins: s.wins + 1 };
}

// Without the slack, two failures minutes apart give D = 1.9999 and never reach theta_split = 2.
const slack = 1 - Math.exp(-lambda * C.sameDayHours * 3_600_000);
export const shouldSplit = (s: DecayState) => s.D >= C.split - slack;
/** Coarsen only after M successes in a row and D below theta_merge, which is below theta_split. */
export const shouldMerge = (s: DecayState) => s.wins >= C.mergeAfter && s.D < C.merge;

/** Words for the generic split, used when a step has no authored smaller steps. */
export const GENERIC_SPLIT = ["Get ready to start", "Get close to where it happens", "Find the first thing you need"] as const;

/**
 * The generic split as a chain: three preparation steps, then the original step.
 * Ids are `${id}~0`, `${id}~1`, `${id}~2`, `${id}~3`. Wording assumes no sight and no standing.
 */
export function genericSplit(id: string): (DagNode & { label: string; original?: true })[] {
  const prep = GENERIC_SPLIT.map((label, i) => ({ id: `${id}~${i}`, needs: i === 0 ? [] : [`${id}~${i - 1}`], label }));
  return [...prep, { id: `${id}~3`, needs: [`${id}~2`], label: "", original: true as const }];
}
