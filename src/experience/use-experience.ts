"use client";

import { useLessMotion, useSettings } from "@/lib/store/settings";
import { effectiveExperience } from "./mode";

/** The person's choice, and what actually runs. */
export function useExperience() {
  const [settings] = useSettings();
  const lessMotion = useLessMotion();
  const experience = effectiveExperience(settings.experience, lessMotion);
  return { chosen: settings.experience, experience, lessMotion };
}
