import type { Task } from "./types";

/**
 * Where a task starts for this person. At level n, the first n steps of the task
 * are treated as already done, so the first step offered is a bigger one.
 */
export type Steady = {
  level: number;
  doneInARow: number; // steps completed in a row on this task
  smallerInARow: number; // "make it smaller" taps in a row on this task
  lastActive?: string; // ISO date, e.g. "2026-11-29"
};

export const FRESH_START: Steady = { level: 0, doneInARow: 0, smallerInARow: 0 };

export const DONE_TO_RISE = 3;
export const SMALLER_TO_DROP = 2;
export const MISSED_DAYS_TO_DROP = 2;

/** The highest level always leaves at least one step to do. */
function clampLevel(level: number, task: Task): number {
  return Math.min(Math.max(level, 0), task.steps.length - 1);
}

/** A step was done. Three in a row moves the starting point up one level. */
export function afterDone(s: Steady, task: Task, today: string): Steady {
  const doneInARow = s.doneInARow + 1;
  const rise = doneInARow >= DONE_TO_RISE;
  return {
    level: clampLevel(rise ? s.level + 1 : s.level, task),
    doneInARow: rise ? 0 : doneInARow,
    smallerInARow: 0,
    lastActive: today,
  };
}

/** The person asked for smaller. Twice in a row moves the starting point down one level. */
export function afterSmaller(s: Steady, task: Task, today: string): Steady {
  const smallerInARow = s.smallerInARow + 1;
  const drop = smallerInARow >= SMALLER_TO_DROP;
  return {
    level: clampLevel(drop ? s.level - 1 : s.level, task),
    doneInARow: 0,
    smallerInARow: drop ? 0 : smallerInARow,
    lastActive: today,
  };
}

/** Whole days between two ISO dates with nothing in them. Yesterday to today is 0. */
export function missedDays(lastActive: string, today: string): number {
  const dayMs = 86_400_000;
  return Math.max(0, Math.round((Date.parse(today) - Date.parse(lastActive)) / dayMs) - 1);
}

/**
 * Call when the task is opened. After two or more missed days it starts one level
 * lower: tomorrow starts small. It never drops below the first step.
 */
export function afterGap(s: Steady, task: Task, today: string): Steady {
  const drop = s.lastActive !== undefined && missedDays(s.lastActive, today) >= MISSED_DAYS_TO_DROP;
  if (!drop) return { ...s, lastActive: today };
  return { level: clampLevel(s.level - 1, task), doneInARow: 0, smallerInARow: 0, lastActive: today };
}

/** The steps treated as done when the task starts at this level: its first `level` steps. */
export function startingDone(task: Task, level: number): Set<string> {
  return new Set(task.steps.slice(0, clampLevel(level, task)).map((step) => step.id));
}
