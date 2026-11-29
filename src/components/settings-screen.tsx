"use client";

import { useSettings } from "@/lib/store/settings";
import { chime } from "@/lib/voice/chime";
import { MAX_RATE, MIN_RATE, speak } from "@/lib/voice/speak";
import { useCanSpeak } from "@/lib/voice/use-voice";
import { Pebble } from "./pebble";
import { ThemeToggle } from "./theme-toggle";

/** Words, not numbers, for the voice speed. */
function speedWords(rate: number): string {
  if (rate < 0.75) return "Slow";
  if (rate < 0.85) return "Gentle";
  if (rate < 1.05) return "Usual";
  if (rate < 1.25) return "Brisk";
  return "Quick";
}

// Minimal for now: the voice and sound settings Today needs. The full settings come later.
export function SettingsScreen() {
  const [settings, update] = useSettings();
  const voiceOut = useCanSpeak();
  return (
    <div className="mx-auto w-full max-w-page px-6 pt-2 pb-12 sm:px-12">
      <h1 className="text-heading font-bold">Settings</h1>

      <section aria-labelledby="voice-heading" className="mt-10 grid gap-6">
        <h2 id="voice-heading" className="text-body font-bold">
          Voice and sound
        </h2>

        <Check
          id="speak"
          label="Read each step aloud"
          checked={settings.speak}
          onChange={(speakOn) => update({ speak: speakOn })}
        />

        <div className="grid gap-3">
          <label htmlFor="rate" className="font-bold">
            Voice speed: {speedWords(settings.rate)}
          </label>
          <input
            id="rate"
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
              <Pebble onClick={() => void speak("Your first step is: open the fridge.", { rate: settings.rate })}>
                Hear it
              </Pebble>
            </div>
          )}
        </div>

        <Check
          id="chime"
          label="Soft chime when a step is done"
          checked={settings.chime}
          onChange={(chimeOn) => {
            update({ chime: chimeOn });
            if (chimeOn) chime();
          }}
        />
      </section>

      <section aria-labelledby="look-heading" className="mt-12 grid gap-4">
        <h2 id="look-heading" className="text-body font-bold">
          Colours
        </h2>
        <p className="text-ink-soft">Auto follows your device. Light and dark stay as you set them.</p>
        <div>
          <ThemeToggle />
        </div>
      </section>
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
