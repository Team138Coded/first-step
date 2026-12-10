import type { Experience } from "@/lib/store/settings";

/*
 * How story screens behave. Cinematic (shown as Moving): Wren blinks and breathes in the
 * dusk scene. Calm (shown as Still): nothing moves on its own. Step: Next and Back
 * buttons instead of scrolling.
 *
 * PRODUCT.md wins over CINEMATIC.md here: when the device or the person asks for less
 * motion, live motion is off, with no override. Cinematic becomes Calm; Step by step
 * stays, with instant changes.
 */

export function effectiveExperience(chosen: Experience, lessMotion: boolean): Experience {
  return lessMotion && chosen === "cinematic" ? "calm" : chosen;
}
