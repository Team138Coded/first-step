"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useLessMotion, useSettings, type TextSize } from "@/lib/store/settings";
import { MAX_RATE, MIN_RATE, cancelSpeech, speak } from "@/lib/voice/speak";
import { useCanSpeak } from "@/lib/voice/use-voice";
import { ChoiceGroup } from "./choice-group";
import { Pebble } from "./pebble";
import { speedWords } from "./settings-form";
import { Piece } from "./piece";
import { Stage } from "./stage";

const STEPS = ["welcome", "name", "voice", "text", "example"] as const;
type Step = (typeof STEPS)[number];

const TEXT_SIZES = [
  { value: "usual", label: "Usual" },
  { value: "large", label: "Large" },
  { value: "larger", label: "Larger" },
] as const satisfies readonly { value: TextSize; label: string }[];

const EXAMPLE = "Your first step is: open the fridge.";

/** First visit: a few gentle choices, one at a time, then one example step spoken aloud. */
export function OnboardingScreen() {
  const [settings, update] = useSettings();
  const router = useRouter();
  const voiceOut = useCanSpeak();
  const reduce = useLessMotion();
  const [step, setStep] = useState<Step>("welcome");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => () => cancelSpeech(), []);

  // Each new step moves focus to its question, so a screen reader reads it straight away.
  useEffect(() => {
    if (moved.current) headingRef.current?.focus();
  }, [step]);

  function go(next: Step) {
    moved.current = true;
    setStep(next);
    if (next === "example") void speak(EXAMPLE, { rate: settings.rate });
  }

  function finish() {
    update({ onboarded: true });
    router.push("/today");
  }

  const index = STEPS.indexOf(step);
  const heading = (text: string) => (
    <h1 ref={headingRef} tabIndex={-1} className="text-heading font-bold outline-none">
      {text}
    </h1>
  );

  return (
    <div className="mx-auto w-full max-w-page px-6 pt-6 pb-16 sm:px-12">
      <div aria-hidden className="mb-8 flex gap-2">
        {STEPS.map((s, i) => (
          <span key={s} className={`size-3 rounded-full border-2 border-ink-soft ${i <= index ? "bg-ink-soft" : ""}`} />
        ))}
      </div>

      {step === "welcome" && (
        <>
          {heading("Welcome to First Step")}
          <p className="mt-4 max-w-prose">One small step at a time. A few quick choices, then your first step.</p>
          <Pebble variant="primary" className="mt-10" onClick={() => go("name")}>
            Let&apos;s start
          </Pebble>
        </>
      )}

      {step === "name" && (
        <>
          {heading("What should First Step call you?")}
          <label htmlFor="onboarding-name" className="mt-6 grid max-w-md gap-2">
            <span className="text-ink-soft">Your name, or leave it empty. It stays on this device.</span>
            <input
              id="onboarding-name"
              type="text"
              autoComplete="given-name"
              maxLength={40}
              value={settings.name}
              onChange={(e) => update({ name: e.target.value })}
              className="min-h-14 w-full min-w-0 border-2 border-ink bg-paper px-4 text-body text-on-paper"
            />
          </label>
          <div className="mt-10 flex flex-col items-start gap-4">
            <Pebble variant="primary" onClick={() => go("voice")}>
              Next
            </Pebble>
          </div>
        </>
      )}

      {step === "voice" && (
        <>
          {heading("How fast should First Step talk?")}
          <div className="mt-6 grid max-w-md gap-3">
            <label htmlFor="onboarding-rate" className="font-bold">
              Voice speed: {speedWords(settings.rate)}
            </label>
            <input
              id="onboarding-rate"
              type="range"
              min={MIN_RATE}
              max={MAX_RATE}
              step={0.1}
              value={settings.rate}
              aria-valuetext={speedWords(settings.rate)}
              onChange={(e) => update({ rate: Number(e.target.value) })}
              className="h-12 w-full"
            />
          </div>
          <div className="mt-10 flex flex-col items-start gap-4">
            <Pebble variant="primary" onClick={() => go("text")}>
              Next
            </Pebble>
            {voiceOut && <Pebble onClick={() => void speak("This is how I sound.", { rate: settings.rate })}>Hear it</Pebble>}
          </div>
        </>
      )}

      {step === "text" && (
        <>
          {heading("Pick a text size that's easy to read")}
          <p className="mt-4 max-w-prose">This sentence changes as you choose.</p>
          <div className="mt-6">
            <ChoiceGroup label="Text size" value={settings.textSize} options={TEXT_SIZES} onChange={(v) => update({ textSize: v })} />
          </div>
          <Pebble variant="primary" className="mt-10" onClick={() => go("example")}>
            Next
          </Pebble>
        </>
      )}

      {step === "example" && (
        <>
          {heading("Here's what a step looks like")}
          <p className="mt-4 max-w-prose">
            One step at a time. When it&apos;s done, tap or say &ldquo;I did it.&rdquo; If it feels big, ask for smaller.
          </p>
          <Stage figureKey="example" reduce={reduce} className="h-[clamp(10rem,28vh,17rem)]" />
          <Piece state="now" shape={2} className="mx-auto">
            Open the fridge
          </Piece>
          <div className="mt-8 flex flex-col items-start gap-4">
            <Pebble variant="primary" onClick={finish}>
              I&apos;m ready
            </Pebble>
            {voiceOut && <Pebble onClick={() => void speak(EXAMPLE, { rate: settings.rate })}>Say it again</Pebble>}
          </div>
        </>
      )}
    </div>
  );
}
