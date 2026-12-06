"use client";

import { useLessMotion, useSettings } from "@/lib/store/settings";
import { effectiveExperience, scenesAnimate } from "./mode";

/** The person's choice, what actually runs, and whether scenes may crossfade. */
export function useExperience() {
  const [settings] = useSettings();
  const lessMotion = useLessMotion();
  const experience = effectiveExperience(settings.experience, lessMotion);
  return { chosen: settings.experience, experience, lessMotion, animate: scenesAnimate(experience, lessMotion) };
}
