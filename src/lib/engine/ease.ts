import type { Ease, EaseWeights } from "./types";

/** Every rating counts the same until the person tunes it in settings. */
export const EVEN_WEIGHTS: EaseWeights = { vague: 1, physical: 1, novel: 1, sensory: 1 };

/** Lower means easier to start: each 0–5 rating times how much the person wants it to count. */
export function easeScore(ease: Ease, weights: EaseWeights = EVEN_WEIGHTS): number {
  return (
    ease.vague * weights.vague +
    ease.physical * weights.physical +
    ease.novel * weights.novel +
    ease.sensory * weights.sensory
  );
}
