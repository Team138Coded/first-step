"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import type { Window } from "@/lib/engine/checkins";
import { EVEN_WEIGHTS } from "@/lib/engine/ease";
import type { EaseWeights, Format } from "@/lib/engine/types";
import { isFormat } from "@/lib/lesson";
import { DEFAULT_RATE, clampRate, configureSpeech } from "@/lib/voice/speak";
import { SETTINGS_KEY } from "@/lib/boot-script";
import { persisted } from "./persisted";

export type TextSize = "usual" | "large" | "larger";
export type Contrast = "usual" | "more";
export type MotionSetting = "auto" | "less";
export type Experience = "cinematic" | "calm" | "step";
export type InputWay = "touch" | "voice" | "keyboard" | "switch";
export type Volume = "quiet" | "medium" | "louder";
export type Spacing = "usual" | "wide";
export type Tone = "younger" | "grown"; // DESIGN 9: same world, different voice
export type Reading = "standard" | "easy"; // Easy Read: very short sentences, one idea each
export type StorySetting = "on" | "light" | "off"; // light: chapter moments only

export const INPUT_WAYS: readonly InputWay[] = ["touch", "voice", "keyboard", "switch"];
export type CheckinPlan = { caregiver: Window; routine: Window; gap: number; max: number };
/** What the Keeper lets the helper see (PRODUCT.md: caregiver view with learner consent). */
export type Share = { steps: boolean; learning: boolean; checkins: boolean };

export type Settings = {
  name: string;
  speak: boolean; // read each new step aloud
  rate: number; // voice speed, 0.6 to 1.4
  pitch: number; // voice pitch, 0.6 to 1.4
  voice: string; // a speechSynthesis voiceURI, or "" for the device's default
  chime: boolean; // soft sounds: the two-note chime. Off until the person turns it on.
  volume: Volume; // how loud the soft sounds are
  haptics: boolean; // a short buzz where the device supports it
  screenReader: boolean; // the person said they use a screen reader: First Step stays quiet and lets it talk
  inputs: InputWay[]; // how the person likes to use the app; every way always works
  experience: Experience; // how the story scenes behave: moving, still, or step by step
  spacing: Spacing; // extra space between letters, words, and lines
  focusMode: boolean; // hide everything but the task
  tone: Tone;
  reading: Reading;
  story: StorySetting;
  textSize: TextSize;
  contrast: Contrast;
  motion: MotionSetting; // auto follows the device; less always uses the gentle crossfade
  format: Format | "notice"; // a favourite lesson format, or let First Step notice
  weights: EaseWeights; // how much each kind of hard counts
  onboarded: boolean;
  pinHash?: string; // the caregiver PIN, hashed; never stored as typed
  checkins: CheckinPlan;
  share: Share;
};

export const DEFAULT_SETTINGS: Settings = {
  name: "",
  speak: true,
  rate: DEFAULT_RATE,
  pitch: 1,
  voice: "",
  chime: false,
  volume: "medium",
  haptics: false,
  screenReader: false,
  inputs: [],
  experience: "calm",
  spacing: "usual",
  focusMode: false,
  tone: "grown",
  reading: "standard",
  story: "on",
  textSize: "usual",
  contrast: "usual",
  motion: "auto",
  format: "notice",
  weights: EVEN_WEIGHTS,
  onboarded: false,
  checkins: { caregiver: { start: 600, end: 720 }, routine: { start: 480, end: 1260 }, gap: 120, max: 2 },
  // On, as the caregiver view has always shown; the Keeper can turn each part off in More, The Helper.
  share: { steps: true, learning: true, checkins: true },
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
  const sh = isRecord(s.share) ? s.share : {};
  const flag = (v: unknown, fallback: boolean) => (typeof v === "boolean" ? v : fallback);
  const d = DEFAULT_SETTINGS;
  return {
    name: typeof s.name === "string" ? s.name.slice(0, 40) : d.name,
    speak: typeof s.speak === "boolean" ? s.speak : d.speak,
    rate: typeof s.rate === "number" ? clampRate(s.rate) : d.rate,
    pitch: inRange(s.pitch, 0.6, 1.4, d.pitch),
    voice: typeof s.voice === "string" ? s.voice.slice(0, 200) : d.voice,
    chime: typeof s.chime === "boolean" ? s.chime : d.chime,
    volume: oneOf(s.volume, ["quiet", "medium", "louder"] as const, d.volume),
    haptics: typeof s.haptics === "boolean" ? s.haptics : d.haptics,
    screenReader: typeof s.screenReader === "boolean" ? s.screenReader : d.screenReader,
    inputs: Array.isArray(s.inputs) ? INPUT_WAYS.filter((w) => (s.inputs as unknown[]).includes(w)) : d.inputs,
    experience: oneOf(s.experience, ["cinematic", "calm", "step"] as const, d.experience),
    spacing: oneOf(s.spacing, ["usual", "wide"] as const, d.spacing),
    focusMode: typeof s.focusMode === "boolean" ? s.focusMode : d.focusMode,
    tone: oneOf(s.tone, ["younger", "grown"] as const, d.tone),
    reading: oneOf(s.reading, ["standard", "easy"] as const, d.reading),
    story: oneOf(s.story, ["on", "light", "off"] as const, d.story),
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
    share: { steps: flag(sh.steps, d.share.steps), learning: flag(sh.learning, d.share.learning), checkins: flag(sh.checkins, d.share.checkins) },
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

const REDUCE = "(prefers-reduced-motion: reduce)";
const watchReduce = (notify: () => void) => {
  const media = matchMedia(REDUCE);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
};

/** Gentle motion when the device asks for it or the person chose it in settings. Follows the device live. */
export function useLessMotion(): boolean {
  const device = useSyncExternalStore(watchReduce, () => matchMedia(REDUCE).matches, () => false);
  const [settings] = useSettings();
  return device || settings.motion === "less";
}

/**
 * Text size, contrast, motion, spacing, and focus mode live on <html> so the whole app
 * follows them. The chosen voice and pitch become the speech defaults for every line.
 */
export function SettingsEffects() {
  const [settings] = useSettings();
  useEffect(() => {
    const root = document.documentElement.dataset;
    root.textSize = settings.textSize;
    root.contrast = settings.contrast;
    root.motion = settings.motion;
    root.spacing = settings.spacing;
    root.focusMode = String(settings.focusMode);
  }, [settings.textSize, settings.contrast, settings.motion, settings.spacing, settings.focusMode]);
  useEffect(() => configureSpeech({ voice: settings.voice, pitch: settings.pitch }), [settings.voice, settings.pitch]);
  return null;
}


/** The caregiver PIN is stored only as a SHA-256 hash, salted with the app name. */
export async function hashPin(pin: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`first-step:${pin}`));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}
