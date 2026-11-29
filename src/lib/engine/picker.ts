import { EVEN_WEIGHTS, easeScore } from "./ease";
import type { EaseWeights, SubStep } from "./types";

export type Candidate = { taskId: string; step: SubStep };

/** A task the person recently managed to start gets a head start, as if its step were this much easier. */
export const RECENT_START_BONUS = 3;

type PickOptions = {
  weights?: EaseWeights;
  recentlyStarted?: ReadonlySet<string>; // task ids
  notNowTask?: string; // the task the person just said "not now" to
};

/**
 * Pick the ready step most likely to get started: easy to begin, from a task the
 * person recently managed to start. Ties go to the easiest step, then to list order.
 * "Not now" leaves that task out. Mid-task, pass only that task's ready steps.
 * Returns undefined when nothing is ready.
 */
export function pickNext(
  candidates: readonly Candidate[],
  { weights = EVEN_WEIGHTS, recentlyStarted = new Set(), notNowTask }: PickOptions = {},
): Candidate | undefined {
  return candidates
    .filter((c) => c.taskId !== notNowTask)
    .map((c) => {
      const ease = easeScore(c.step.ease, weights);
      const headStart = recentlyStarted.has(c.taskId) ? RECENT_START_BONUS : 0;
      return { c, ease, startCost: ease - headStart };
    })
    .sort((a, b) => a.startCost - b.startCost || a.ease - b.ease)[0]?.c;
}
