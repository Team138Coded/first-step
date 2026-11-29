/*
 * Hidden knowing: each topic has a number from 0 to 1 that is never shown to the
 * learner. It is only ever used to choose what comes next.
 */

/** At or above this, a topic counts as comfortable and opens the topics that need it. */
export const COMFORTABLE = 0.7;

/** After a good moment, move a quarter of the way toward 1. */
export function afterGood(m: number): number {
  return m + 0.25 * (1 - m);
}

/** After a hard moment, drop a little: 15% of where it was. */
export function afterHard(m: number): number {
  return m - 0.15 * m;
}

export function isComfortable(m: number): boolean {
  return m >= COMFORTABLE;
}

/** Which lesson level to teach: deeper as the topic gets more familiar. */
export function lessonLevel(m: number): 1 | 2 | 3 {
  if (m < 0.3) return 1;
  if (m < 0.55) return 2;
  return 3;
}
