"use client";

import type { ReactNode } from "react";
import type { EaseWeights, Format } from "@/lib/engine/types";
import { type Contrast, type MotionSetting, type TextSize, useSettings } from "@/lib/store/settings";
import { chime } from "@/lib/voice/chime";
import { MAX_RATE, MIN_RATE, speak } from "@/lib/voice/speak";
import { useCanSpeak } from "@/lib/voice/use-voice";
import { ChoiceGroup } from "./choice-group";
import { Pebble } from "./pebble";
import { ThemeToggle } from "./theme-toggle";

/** Words, not numbers, for the voice speed. */
export function speedWords(rate: number): string {
  if (rate < 0.75) return "Slow";
  if (rate < 0.85) return "Gentle";
  if (rate < 1.05) return "Usual";
  if (rate < 1.25) return "Brisk";
  return "Quick";
}

const TEXT_SIZES = [
  { value: "usual", label: "Usual" },
  { value: "large", label: "Large" },
  { value: "larger", label: "Larger" },
] as const satisfies readonly { value: TextSize; label: string }[];

const CONTRASTS = [
  { value: "usual", label: "Usual" },
  { value: "more", label: "More contrast" },
] as const satisfies readonly { value: Contrast; label: string }[];

const MOTIONS = [
  { value: "auto", label: "Follow my device" },
  { value: "less", label: "Less motion" },
] as const satisfies readonly { value: MotionSetting; label: string }[];

const FORMATS = [
  { value: "notice", label: "Let First Step notice" },
  { value: "story", label: "A story" },
  { value: "listen", label: "Listen along" },
  { value: "picture", label: "A picture in words" },
  { value: "game", label: "A little game" },
] as const satisfies readonly { value: Format | "notice"; label: string }[];

// How much each kind of hard counts. Words map to weights the picker uses.
const WEIGHT_CHOICES = [
  { value: "less", label: "Not much" },
  { value: "some", label: "Some" },
  { value: "more", label: "A lot" },
] as const;
type WeightWord = (typeof WEIGHT_CHOICES)[number]["value"];
const WEIGHT_OF: Record<WeightWord, number> = { less: 0.5, some: 1, more: 2 };
const wordFor = (w: number): WeightWord => (w < 0.75 ? "less" : w < 1.5 ? "some" : "more");

const HARD_THINGS: { key: keyof EaseWeights; label: string }[] = [
  { key: "vague", label: "Steps that feel unclear" },
  { key: "physical", label: "Steps with a lot of moving about" },
  { key: "novel", label: "New or unfamiliar steps" },
  { key: "sensory", label: "Noise, bright light, or textures" },
];

/** Every setting, in plain words. Used on Settings and in the caregiver view. */
export function SettingsForm({ idPrefix = "settings" }: { idPrefix?: string }) {
  const [settings, update] = useSettings();
  const voiceOut = useCanSpeak();
  const id = (part: string) => `${idPrefix}-${part}`;

  return (
    <div className="grid grid-cols-1 gap-12">
      <Section id={id("you")} title="You">
        <label htmlFor={id("name")} className="grid max-w-md gap-2">
          <span className="font-bold">Name</span>
          <span className="text-small text-ink-soft">Used in the greeting. It stays on this device.</span>
          <input
            id={id("name")}
            type="text"
            autoComplete="given-name"
            maxLength={40}
            value={settings.name}
            onChange={(e) => update({ name: e.target.value })}
            className="min-h-12 w-full min-w-0 rounded-2xl border-2 border-ink-soft bg-pool px-4 text-body text-ink"
          />
        </label>
      </Section>

      <Section id={id("voice")} title="Voice and sound">
        <Check id={id("speak")} label="Read each step aloud" checked={settings.speak} onChange={(on) => update({ speak: on })} />
        <div className="grid gap-3">
          <label htmlFor={id("rate")} className="font-bold">
            Voice speed: {speedWords(settings.rate)}
          </label>
          <input
            id={id("rate")}
            type="range"
            min={MIN_RATE}
            max={MAX_RATE}
            step={0.1}
            value={settings.rate}
            aria-valuetext={speedWords(settings.rate)}
            onChange={(e) => update({ rate: Number(e.target.value) })}
            className="h-12 w-full max-w-md"
          />
          {voiceOut && (
            <div>
              <Pebble onClick={() => void speak("Your first step is: open the fridge.", { rate: settings.rate })}>Hear it</Pebble>
            </div>
          )}
        </div>
        <Check
          id={id("chime")}
          label="Soft chime when a step is done"
          checked={settings.chime}
          onChange={(on) => {
            update({ chime: on });
            if (on) chime();
          }}
        />
      </Section>

      <Section id={id("look")} title="How it looks">
        <Row label="Text size">
          <ChoiceGroup label="Text size" value={settings.textSize} options={TEXT_SIZES} onChange={(v) => update({ textSize: v })} />
        </Row>
        <Row label="Contrast">
          <ChoiceGroup label="Contrast" value={settings.contrast} options={CONTRASTS} onChange={(v) => update({ contrast: v })} />
        </Row>
        <Row label="Motion">
          <ChoiceGroup label="Motion" value={settings.motion} options={MOTIONS} onChange={(v) => update({ motion: v })} />
        </Row>
        <Row label="Colours" hint="Auto follows your device. Light and dark stay as you set them.">
          <ThemeToggle />
        </Row>
      </Section>

      <Section id={id("learn")} title="Learning">
        <Row label="Start lessons with">
          <ChoiceGroup label="Start lessons with" value={settings.format} options={FORMATS} onChange={(v) => update({ format: v })} />
        </Row>
      </Section>

      <Section id={id("hard")} title="What makes a step feel harder?">
        <p className="-mt-2 max-w-prose text-ink-soft">First Step offers the easiest first step. This tells it what counts as hard for you.</p>
        {HARD_THINGS.map(({ key, label }) => (
          <Row key={key} label={label}>
            <ChoiceGroup
              label={label}
              value={wordFor(settings.weights[key])}
              options={WEIGHT_CHOICES}
              onChange={(v) => update({ weights: { ...settings.weights, [key]: WEIGHT_OF[v] } })}
            />
          </Row>
        ))}
      </Section>
    </div>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid grid-cols-1 gap-6">
      <h2 id={id} className="text-body font-bold">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="grid gap-2">
      <p className="font-bold">{label}</p>
      {hint && <p className="text-small text-ink-soft">{hint}</p>}
      <div>{children}</div>
    </div>
  );
}

function Check({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label htmlFor={id} className="flex min-h-12 cursor-pointer items-center gap-4 font-bold">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-6 shrink-0" />
      {label}
    </label>
  );
}
