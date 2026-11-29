"use client";

import { useReducedMotion } from "motion/react";
import { useCallback, useEffect, useSyncExternalStore } from "react";
import type { Window } from "@/lib/engine/checkins";
import { EVEN_WEIGHTS } from "@/lib/engine/ease";
import type { EaseWeights, Format } from "@/lib/engine/types";
import { isFormat } from "@/lib/lesson";
import { DEFAULT_RATE, clampRate } from "@/lib/voice/speak";
import { SETTINGS_KEY } from "@/lib/boot-script";
import { persisted } from "./persisted";

export type TextSize = "usual" | "large" | "larger";
export type Contrast = "usual" | "more";
export type MotionSetting = "auto" | "less";
export type CheckinPlan = { caregiver: Window; routine: Window; gap: number; max: number };

export type Settings = {
  name: string;
  speak: boolean; // read each new step aloud
  rate: number; // voice speed, 0.6 to 1.4
  chime: boolean; // soft two-note chime when a step is done
  textSize: TextSize;
  contrast: Contrast;
  motion: MotionSetting; // auto follows the device; less always uses the gentle crossfade
  format: Format | "notice"; // a favourite lesson format, or let First Step notice
  weights: EaseWeights; // how much each kind of hard counts
  onboarded: boolean;
  pinHash?: string; // the caregiver PIN, hashed; never stored as typed
  checkins: CheckinPlan;
};

export const DEFAULT_SETTINGS: Settings = {
  name: "",
  speak: true,
  rate: DEFAULT_RATE,
  chime: true,
  textSize: "usual",
  contrast: "usual",
  motion: "auto",
  format: "notice",
  weights: EVEN_WEIGHTS,
  onboarded: false,
  checkins: { caregiver: { start: 600, end: 720 }, routine: { start: 480, end: 1260 }, gap: 120, max: 2 },
};

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const oneOf = <T extends string>(v: unknown, options: readonly T[], fallback: T): T => (options.includes(v as T) ? (v as T) : fallback);
const inRange = (v: unknown, min: number, max: number, fallback: number) =>
  typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? v : fallback;

function readWindow(v: unknown, fallback: Window): Window {
  if (!isRecord(v)) return fallback;
  const start = inRange(v.start, 0, 1440, fallback.start);
  const end = inRange(v.end, 0, 1440, fallback.end);
  return start < end ? { start, end } : fallback;
}

/** Trust boundary: keep each field only if it has the right shape; anything else takes its default. */
function read(saved: unknown): Settings {
  const s = isRecord(saved) ? saved : {};
  const w = isRecord(s.weights) ? s.weights : {};
  const c = isRecord(s.checkins) ? s.checkins : {};
  const d = DEFAULT_SETTINGS;
  return {
    name: typeof s.name === "string" ? s.name.slice(0, 40) : d.name,
    speak: typeof s.speak === "boolean" ? s.speak : d.speak,
    rate: typeof s.rate === "number" ? clampRate(s.rate) : d.rate,
    chime: typeof s.chime === "boolean" ? s.chime : d.chime,
    textSize: oneOf(s.textSize, ["usual", "large", "larger"] as const, d.textSize),
    contrast: oneOf(s.contrast, ["usual", "more"] as const, d.contrast),
    motion: oneOf(s.motion, ["auto", "less"] as const, d.motion),
    format: s.format === "notice" || isFormat(s.format) ? s.format : d.format,
    weights: {
      vague: inRange(w.vague, 0, 3, 1),
      physical: inRange(w.physical, 0, 3, 1),
      novel: inRange(w.novel, 0, 3, 1),
      sensory: inRange(w.sensory, 0, 3, 1),
    },
    onboarded: typeof s.onboarded === "boolean" ? s.onboarded : d.onboarded,
    pinHash: typeof s.pinHash === "string" && /^[0-9a-f]{64}$/.test(s.pinHash) ? s.pinHash : undefined,
    checkins: {
      caregiver: readWindow(c.caregiver, d.checkins.caregiver),
      routine: readWindow(c.routine, d.checkins.routine),
      gap: inRange(c.gap, 15, 480, d.checkins.gap),
      max: inRange(c.max, 1, 6, d.checkins.max),
    },
  };
}

const store = persisted(SETTINGS_KEY, isRecord);

let cached: { saved: unknown; settings: Settings } | undefined;

// useSyncExternalStore needs the same object back until something changes.
function snapshot(): Settings {
  const saved = store.get();
  if (!cached || cached.saved !== saved) cached = { saved, settings: read(saved) };
  return cached.settings;
}

/** The current settings, read when acting (not during render). */
export const currentSettings = snapshot;

export function useSettings(): [Settings, (change: Partial<Settings>) => void] {
  const settings = useSyncExternalStore(store.subscribe, snapshot, () => DEFAULT_SETTINGS);
  const update = useCallback((change: Partial<Settings>) => store.set({ ...snapshot(), ...change }), []);
  return [settings, update];
}

/** Gentle motion when the device asks for it or the person chose it in settings. */
export function useLessMotion(): boolean {
  const device = useReducedMotion() ?? false;
  const [settings] = useSettings();
  return device || settings.motion === "less";
}

/** Text size, contrast, and motion live on <html> so the whole app follows them. */
export function SettingsEffects() {
  const [settings] = useSettings();
  useEffect(() => {
    const root = document.documentElement.dataset;
    root.textSize = settings.textSize;
    root.contrast = settings.contrast;
    root.motion = settings.motion;
  }, [settings.textSize, settings.contrast, settings.motion]);
  return null;
}


/** The caregiver PIN is stored only as a SHA-256 hash, salted with the app name. */
export async function hashPin(pin: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`first-step:${pin}`));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}
