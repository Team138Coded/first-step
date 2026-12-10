"use client";

import type { ReactNode } from "react";
import type { EaseWeights, Format } from "@/lib/engine/types";
import { useSettings } from "@/lib/store/settings";
import { buzz, chime } from "@/lib/voice/chime";
import { speak } from "@/lib/voice/speak";
import { useCanSpeak } from "@/lib/voice/use-voice";
import { ChoiceGroup } from "./choice-group";
import { CONTRASTS, Check, MOTIONS, READINGS, SPACINGS, STORIES, SceneChoice, TEXT_SIZES, TONES, VOLUMES, VoiceSelect, WordSlider, pitchWords, speedWords } from "./pref-controls";
import { Button } from "./button";
import { ThemeToggle } from "./theme-toggle";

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
          <span className="text-small text-ink-soft">Used in the greeting.</span>
          <input
            id={id("name")}
            type="text"
            autoComplete="given-name"
            maxLength={40}
            value={settings.name}
            onChange={(e) => update({ name: e.target.value })}
            className="min-h-12 w-full min-w-0 border-2 border-ink bg-paper px-4 text-body text-on-paper"
          />
        </label>
      </Section>

      <Section id={id("voice")} title="Voice and sound">
        <Check id={id("speak")} label="Read aloud" checked={settings.speak} onChange={(on) => update({ speak: on })} />
        <Check
          id={id("reader")}
          label="I use a screen reader"
          checked={settings.screenReader}
          onChange={(on) => update({ screenReader: on })}
        />
        {voiceOut && <VoiceSelect id={id("voice-name")} />}
        <WordSlider id={id("rate")} label="Voice speed" value={settings.rate} words={speedWords} onChange={(v) => update({ rate: v })} />
        <WordSlider id={id("pitch")} label="Voice pitch" value={settings.pitch} words={pitchWords} onChange={(v) => update({ pitch: v })} />
        {voiceOut && (
          <div>
            <Button onClick={() => void speak("This is how I sound.", { rate: settings.rate })}>Hear it</Button>
          </div>
        )}
        <Check
          id={id("chime")}
          label="Soft sounds"
          checked={settings.chime}
          onChange={(on) => {
            update({ chime: on });
            if (on) chime(settings.volume);
          }}
        />
        <Row label="Sound volume">
          <ChoiceGroup
            label="Sound volume"
            value={settings.volume}
            options={VOLUMES}
            onChange={(v) => {
              update({ volume: v });
              if (settings.chime) chime(v);
            }}
          />
        </Row>
        <Check
          id={id("haptics")}
          label="Gentle buzz, on phones that can"
          checked={settings.haptics}
          onChange={(on) => {
            update({ haptics: on });
            if (on) buzz();
          }}
        />
      </Section>

      <Section id={id("look")} title="How it looks">
        <Row label="Text size">
          <ChoiceGroup label="Text size" value={settings.textSize} options={TEXT_SIZES} onChange={(v) => update({ textSize: v })} />
        </Row>
        <Row label="Spacing">
          <ChoiceGroup label="Spacing" value={settings.spacing} options={SPACINGS} onChange={(v) => update({ spacing: v })} />
        </Row>
        <Row label="Contrast">
          <ChoiceGroup label="Contrast" value={settings.contrast} options={CONTRASTS} onChange={(v) => update({ contrast: v })} />
        </Row>
        <Row label="Motion">
          <ChoiceGroup label="Motion" value={settings.motion} options={MOTIONS} onChange={(v) => update({ motion: v })} />
        </Row>
        <Row label="Scenes" hint="Story screens. Moving: Wren moves here too. Still: these stay still. Step by step uses Next and Back. Less motion stops all movement.">
          <SceneChoice />
        </Row>
        <Check id={id("focus")} label="Focus mode: hide everything but the task" checked={settings.focusMode} onChange={(on) => update({ focusMode: on })} />
        <Row label="Colours" hint="Auto follows your device. Light and dark stay as you set them.">
          <ThemeToggle />
        </Row>
      </Section>

      <Section id={id("story")} title="Wren and the story">
        <Row label="How Wren talks">
          <ChoiceGroup label="How Wren talks" value={settings.tone} options={TONES} onChange={(v) => update({ tone: v })} />
        </Row>
        <Row label="Reading" hint="Easy Read uses very short sentences, one idea each.">
          <ChoiceGroup label="Reading" value={settings.reading} options={READINGS} onChange={(v) => update({ reading: v })} />
        </Row>
        <Row label="The story" hint="Light keeps only the chapters. Off hides the story; everything still works.">
          <ChoiceGroup label="The story" value={settings.story} options={STORIES} onChange={(v) => update({ story: v })} />
        </Row>
      </Section>

      <Section id={id("learn")} title="Lessons">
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
      <h2 id={id} className="text-heading font-bold">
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
