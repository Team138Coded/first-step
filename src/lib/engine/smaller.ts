import type { Step, SubStep } from "./types";

/** Skipping the same step twice is a quiet sign it's too big. */
export const SKIPS_BEFORE_SMALLER = 2;

/** A step goes smaller when the person asks, or after they skip it twice. No comment, no penalty. */
export function shouldGoSmaller(skips: number, asked: boolean): boolean {
  return asked || skips >= SKIPS_BEFORE_SMALLER;
}

export type Smaller = { finer: SubStep[] } | { reword: string };

/**
 * The smaller version of a step. If it has finer sub-steps, they replace it and are
 * done in order. If not (or it is already a sub-step), say it in the simpler wording.
 */
export function makeSmaller(step: Step | SubStep): Smaller {
  if ("finer" in step && step.finer?.length) return { finer: step.finer };
  return { reword: step.alt };
}
