import type { FeatureKey } from "./config.ts";

/**
 * The one-sentence "Why this step?" answer. Plain words, never a number.
 * `easiest` is true when the step also had the lowest friction of everything on offer;
 * otherwise it won on recent momentum (R or H), which gets its own sentence.
 */
export function whyThisStep(easiest: boolean, dominant: FeatureKey): string {
  if (!easiest) return "You have been getting started on this one lately.";
  if (dominant === "nov") return "It is the easiest thing to start right now. It is a little new, so take it slowly.";
  return "It is the easiest thing to start right now.";
}

/** The debug line the CLI prints: never shown in the app. */
export const decisionLine = (label: string, F: number, P: number, dominant: FeatureKey) =>
  `chose "${label}" because friction ${F.toFixed(2)} (likelihood ${P.toFixed(2)}, hardest part: ${dominant})`;
