"use client";

import { useCallback, useSyncExternalStore } from "react";
import { DEFAULT_RATE, clampRate } from "@/lib/voice/speak";
import { persisted } from "./persisted";

export type Settings = {
  speak: boolean; // read each new step aloud
  rate: number; // voice speed, 0.6 to 1.4
  chime: boolean; // soft two-note chime when a step is done
};

export const DEFAULT_SETTINGS: Settings = { speak: true, rate: DEFAULT_RATE, chime: true };

/** Trust boundary: keep only fields with the right type; missing ones take defaults. */
function isPartialSettings(v: unknown): v is Partial<Settings> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

const store = persisted("first-step-settings", isPartialSettings);

function read(saved: Partial<Settings> | undefined): Settings {
  return {
    speak: typeof saved?.speak === "boolean" ? saved.speak : DEFAULT_SETTINGS.speak,
    rate: typeof saved?.rate === "number" ? clampRate(saved.rate) : DEFAULT_SETTINGS.rate,
    chime: typeof saved?.chime === "boolean" ? saved.chime : DEFAULT_SETTINGS.chime,
  };
}

let cached: { saved: Partial<Settings> | undefined; settings: Settings } | undefined;

// useSyncExternalStore needs the same object back until something changes.
function snapshot(): Settings {
  const saved = store.get();
  if (!cached || cached.saved !== saved) cached = { saved, settings: read(saved) };
  return cached.settings;
}

export function useSettings(): [Settings, (change: Partial<Settings>) => void] {
  const settings = useSyncExternalStore(store.subscribe, snapshot, () => DEFAULT_SETTINGS);
  const update = useCallback((change: Partial<Settings>) => store.set({ ...snapshot(), ...change }), []);
  return [settings, update];
}
