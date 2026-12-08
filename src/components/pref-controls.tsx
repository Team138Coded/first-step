"use client";

import { useEffect, useState } from "react";
import { useExperience } from "@/experience/use-experience";
import {
  type Contrast,
  type Experience,
  type MotionSetting,
  type Reading,
  type Spacing,
  type StorySetting,
  type TextSize,
  type Tone,
  type Volume,
  useSettings,
} from "@/lib/store/settings";
import { MAX_RATE, MIN_RATE, listVoices } from "@/lib/voice/speak";
import { ChoiceGroup } from "./choice-group";

/*
 * The preference controls, shared by setup and Settings so both say the same words.
 * Every value is shown in words, never as a number.
 */

/** Words, not numbers, for the voice speed. */
export function speedWords(rate: number): string {
  if (rate < 0.75) return "Slow";
  if (rate < 0.85) return "Gentle";
  if (rate < 1.05) return "Usual";
  if (rate < 1.25) return "Brisk";
  return "Quick";
}

export function pitchWords(pitch: number): string {
  if (pitch < 0.85) return "Lower";
  if (pitch < 1.15) return "Usual";
  return "Higher";
}

export const TEXT_SIZES = [
  { value: "usual", label: "Usual" },
  { value: "large", label: "Large" },
  { value: "larger", label: "Larger" },
] as const satisfies readonly { value: TextSize; label: string }[];

export const SPACINGS = [
  { value: "usual", label: "Usual" },
  { value: "wide", label: "More space" },
] as const satisfies readonly { value: Spacing; label: string }[];

export const CONTRASTS = [
  { value: "usual", label: "Usual" },
  { value: "more", label: "More contrast" },
] as const satisfies readonly { value: Contrast; label: string }[];

export const MOTIONS = [
  { value: "auto", label: "Follow my device" },
  { value: "less", label: "Less motion" },
] as const satisfies readonly { value: MotionSetting; label: string }[];

/** DESIGN.md 9: the adaptation settings. Same world for everyone; only the voice changes. */
export const TONES = [
  { value: "grown", label: "Grown" },
  { value: "younger", label: "Younger" },
] as const satisfies readonly { value: Tone; label: string }[];

export const READINGS = [
  { value: "standard", label: "Standard" },
  { value: "easy", label: "Easy Read" },
] as const satisfies readonly { value: Reading; label: string }[];

export const STORIES = [
  { value: "on", label: "On" },
  { value: "light", label: "Light" },
  { value: "off", label: "Off" },
] as const satisfies readonly { value: StorySetting; label: string }[];

export const VOLUMES = [
  { value: "quiet", label: "Quiet" },
  { value: "medium", label: "Medium" },
  { value: "louder", label: "Louder" },
] as const satisfies readonly { value: Volume; label: string }[];

export const SCENE_MODES = [
  { value: "cinematic", label: "Moving" },
  { value: "calm", label: "Still" },
  { value: "step", label: "Step by step" },
] as const satisfies readonly { value: Experience; label: string }[];

/** How story scenes behave. Says plainly when less motion keeps them still. */
export function SceneChoice() {
  const [settings, update] = useSettings();
  const { lessMotion } = useExperience();
  return (
    <div className="grid gap-2">
      <ChoiceGroup label="Scenes" value={settings.experience} options={SCENE_MODES} onChange={(v) => update({ experience: v })} />
      {lessMotion && settings.experience === "cinematic" && (
        <p className="text-small text-ink-soft">Less motion is on, so scenes stay still.</p>
      )}
    </div>
  );
}

export function Check({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label htmlFor={id} className="flex min-h-12 cursor-pointer items-center gap-4 font-bold">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-6 shrink-0" />
      {/* At 200% text on a phone a long word must still wrap, not push the page sideways. */}
      <span className="min-w-0 [overflow-wrap:anywhere]">{label}</span>
    </label>
  );
}

/** A slider whose value is read out and shown as a word. */
export function WordSlider({
  id,
  label,
  value,
  words,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  words: (v: number) => string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="grid max-w-md gap-2">
      <label htmlFor={id} className="font-bold">
        {label}: {words(value)}
      </label>
      <input
        id={id}
        type="range"
        min={MIN_RATE}
        max={MAX_RATE}
        step={0.1}
        value={value}
        aria-valuetext={words(value)}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-12 w-full"
      />
    </div>
  );
}

/** The device's English voices. Browsers load them late, so listen for "voiceschanged". */
export function VoiceSelect({ id }: { id: string }) {
  const [settings, update] = useSettings();
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    const load = () => setVoices(listVoices().filter((v) => v.lang.toLowerCase().startsWith("en")));
    load();
    window.speechSynthesis?.addEventListener?.("voiceschanged", load);
    return () => window.speechSynthesis?.removeEventListener?.("voiceschanged", load);
  }, []);
  return (
    <label htmlFor={id} className="grid max-w-md gap-2">
      <span className="font-bold">Voice</span>
      <select
        id={id}
        value={settings.voice}
        onChange={(e) => update({ voice: e.target.value })}
        className="min-h-12 w-full min-w-0 rounded-md border-2 border-ink bg-paper px-3 text-body text-on-paper"
      >
        <option value="">The device&apos;s usual voice</option>
        {voices.map((v) => (
          <option key={v.voiceURI} value={v.voiceURI}>
            {v.name}
          </option>
        ))}
      </select>
    </label>
  );
}
