import type { Experience } from "@/lib/store/settings";

/*
 * How story scenes behave. Cinematic: scenes drift and crossfade as you scroll. Calm:
 * still pictures, ordinary scrolling, nothing moves on its own. Step: Next and Back
 * buttons instead of scrolling, with the same crossfade.
 *
 * PRODUCT.md wins over CINEMATIC.md here: when the device or the person asks for less
 * motion, live motion is off, with no override. Cinematic becomes Calm; Step by step
 * stays, with instant changes.
 */

export function effectiveExperience(chosen: Experience, lessMotion: boolean): Experience {
  return lessMotion && chosen === "cinematic" ? "calm" : chosen;
}

/** Whether scenes change with a crossfade. Calm and less motion swap instantly. */
export function scenesAnimate(experience: Experience, lessMotion: boolean): boolean {
  return !lessMotion && experience !== "calm";
}
