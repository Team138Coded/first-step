"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { SceneLayer } from "@/experience/scene-layer";
import { optionPhrases } from "@/lib/voice/commands";
import { INPUT_WAYS, type InputWay, type Settings, useSettings } from "@/lib/store/settings";
import { buzz, chime } from "@/lib/voice/chime";
import { MAX_RATE, MIN_RATE, speak } from "@/lib/voice/speak";
import { useScreenVoice, type VoiceAction } from "@/lib/voice/screen-voice";
import { useCanListen, useCanSpeak } from "@/lib/voice/use-voice";
import { Announcer } from "./announcer";
import { Button } from "./button";
import { ChoiceGroup } from "./choice-group";
import {
  CONTRASTS,
  Check,
  MOTIONS,
  SCENE_MODES,
  SPACINGS,
  SceneChoice,
  TEXT_SIZES,
  VOLUMES,
  VoiceSelect,
  WordSlider,
  pitchWords,
  speedWords,
} from "./pref-controls";
import { VoiceButton } from "./voice-button";

const STEPS = ["reader", "input", "speech", "scenes", "sound", "reading", "focus", "done"] as const;
type Step = (typeof STEPS)[number];

const HEADINGS: Record<Step, string> = {
  reader: "Do you use a screen reader?",
  input: "How do you like to use First Step?",
  speech: "How should First Step sound?",
  scenes: "Moving scenes or still ones?",
  sound: "Soft sounds",
  reading: "Make reading easy",
  focus: "Hide everything but the task?",
  done: "You're all set",
};

/** What is said on arriving at each step: the question, then what can be said. */
const LINES: Record<Step, string> = {
  reader: "Do you use a screen reader? Say yes or no.",
  input: "How do you like to use First Step? Say touch, voice, keyboard, or switch, then next.",
  speech: "How should First Step sound? Say faster, slower, higher, lower, or hear it. Then say next.",
  scenes: "Moving scenes or still ones? Say moving, still, or step by step. Then say next.",
  sound: "Soft sounds. Say sounds on or sounds off. Then say next.",
  reading: "Make reading easy. Say larger text, more space, or more contrast. Then say next.",
  focus: "Hide everything but the task? Say yes or no.",
  done: "You're all set. You can change any of this in Settings. Say carry on.",
};

const INPUT_LABELS: Record<InputWay, string> = { touch: "Touch", voice: "Voice", keyboard: "Keyboard", switch: "Switch" };

const nudge = (v: number, by: number) => Math.round(Math.min(MAX_RATE, Math.max(MIN_RATE, v + by)) * 10) / 10;

/**
 * Setup, before anything else: how the person likes to use the app, one question per
 * screen. Every choice is saved as it's made and can be changed later in Settings.
 * The door scene sits behind, so choosing Moving or Still previews it live.
 */
export function SetupScreen() {
  const [settings, update] = useSettings();
  const router = useRouter();
  const canTalk = useCanListen();
  const voiceOut = useCanSpeak();
  const [step, setStep] = useState<Step>("reader");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const index = STEPS.indexOf(step);

  function go(next: Step) {
    moved.current = true;
    setStep(next);
  }
  const next = () => go(STEPS[Math.min(index + 1, STEPS.length - 1)]);
  const back = () => index > 0 && go(STEPS[index - 1]);

  function finish() {
    update({ onboarded: true });
    router.push("/baseline");
  }

  function setReader(uses: boolean) {
    // A screen reader already talks: First Step stays quiet unless the person turns read-aloud back on.
    update(uses ? { screenReader: true, speak: false } : { screenReader: false });
    next();
  }

  function setFocus(on: boolean) {
    update({ focusMode: on });
    next();
  }

  function toggleInput(way: InputWay, on: boolean) {
    update({ inputs: on ? [...settings.inputs, way] : settings.inputs.filter((w) => w !== way) });
  }

  const change = (patch: Partial<Settings>, said: string) => {
    update(patch);
    voice.tell(said);
  };

  const actions: VoiceAction[] = [
    { say: ["back", "go back"], run: back },
    ...(step === "reader"
      ? [
          { say: ["yes", "i do", "yes i do"], run: () => setReader(true) },
          { say: ["no", "i don't", "no i don't"], run: () => setReader(false) },
        ]
      : step === "focus"
        ? [
            { say: ["yes", "hide", "hide the rest"], run: () => setFocus(true) },
            { say: ["no", "show everything"], run: () => setFocus(false) },
          ]
        : step === "done"
          ? [{ say: ["carry on", "next", "done", "start", "ok", "okay"], run: finish }]
          : [{ say: ["next", "done", "carry on", "that's it"], run: next }]),
    ...(step === "input"
      ? INPUT_WAYS.map((way) => ({
          say: optionPhrases(INPUT_LABELS[way]),
          run: () => {
            const on = !settings.inputs.includes(way);
            toggleInput(way, on);
            voice.tell(`${INPUT_LABELS[way]}, ${on ? "chosen" : "not chosen"}.`);
          },
        }))
      : []),
    ...(step === "speech"
      ? [
          { say: ["faster", "quicker"], run: () => change({ rate: nudge(settings.rate, 0.1) }, `Speed: ${speedWords(nudge(settings.rate, 0.1))}.`) },
          { say: ["slower"], run: () => change({ rate: nudge(settings.rate, -0.1) }, `Speed: ${speedWords(nudge(settings.rate, -0.1))}.`) },
          { say: ["higher"], run: () => change({ pitch: nudge(settings.pitch, 0.1) }, `Pitch: ${pitchWords(nudge(settings.pitch, 0.1))}.`) },
          { say: ["lower"], run: () => change({ pitch: nudge(settings.pitch, -0.1) }, `Pitch: ${pitchWords(nudge(settings.pitch, -0.1))}.`) },
          { say: ["hear it", "test", "try it"], run: () => void speak("This is how I sound.", { rate: settings.rate }) },
          { say: ["read aloud on", "talk to me"], run: () => change({ speak: true }, "Read aloud is on.") },
          { say: ["read aloud off", "stay quiet"], run: () => change({ speak: false }, "Read aloud is off.") },
        ]
      : []),
    ...(step === "scenes"
      ? [
          ...SCENE_MODES.map((m) => ({ say: optionPhrases(m.label), run: () => change({ experience: m.value }, `Scenes: ${m.label}.`) })),
          { say: ["less motion"], run: () => change({ motion: "less" }, "Less motion is on.") },
          { say: ["follow my device"], run: () => change({ motion: "auto" }, "Motion follows your device.") },
        ]
      : []),
    ...(step === "sound"
      ? [
          { say: ["sounds on", "sound on"], run: () => (change({ chime: true }, "Soft sounds are on."), chime(settings.volume)) },
          { say: ["sounds off", "sound off", "no sounds"], run: () => change({ chime: false }, "Soft sounds are off.") },
          ...VOLUMES.map((v) => ({ say: optionPhrases(v.label), run: () => (change({ volume: v.value }, `Volume: ${v.label}.`), chime(v.value)) })),
          { say: ["buzz on"], run: () => (change({ haptics: true }, "Buzz is on."), buzz()) },
          { say: ["buzz off"], run: () => change({ haptics: false }, "Buzz is off.") },
        ]
      : []),
    ...(step === "reading"
      ? [
          { say: ["larger text", "larger", "bigger"], run: () => change({ textSize: settings.textSize === "usual" ? "large" : "larger" }, "Text is larger.") },
          { say: ["smaller text", "usual text"], run: () => change({ textSize: "usual" }, "Text is the usual size.") },
          { say: ["more space"], run: () => change({ spacing: "wide" }, "More space between letters and lines.") },
          { say: ["usual space", "less space"], run: () => change({ spacing: "usual" }, "Usual spacing.") },
          { say: ["more contrast"], run: () => change({ contrast: "more" }, "More contrast.") },
          { say: ["usual contrast"], run: () => change({ contrast: "usual" }, "Usual contrast.") },
        ]
      : []),
  ];

  const voice = useScreenVoice({ line: LINES[step], actions, help: `Try saying next or back. Or say again to hear the question.` });

  // Each new step: focus its question, so a screen reader reads it, and say it aloud when read-aloud is on.
  const say = voice.say;
  useEffect(() => {
    if (moved.current) headingRef.current?.focus();
    say(LINES[step]);
  }, [step, say]);

  return (
    <div className="relative flex flex-1 flex-col px-6 py-8 sm:px-12">
      <SceneLayer scene="door" />
      <div className="mx-auto w-full max-w-prose rounded-xl bg-sheet px-6 py-8 text-ink sm:px-10">
        <div aria-hidden className="mb-6 flex gap-2">
          {STEPS.map((s, i) => (
            <span key={s} className={`size-3 rounded-full border-2 border-ink-soft ${i <= index ? "bg-ink-soft" : ""}`} />
          ))}
        </div>
        <h1 ref={headingRef} tabIndex={-1} className="text-heading font-bold outline-none">
          {HEADINGS[step]}
        </h1>

        <div className="mt-6 grid gap-6">
          {step === "reader" && (
            <>
              <p>If you do, First Step stays quiet and lets your screen reader do the talking.</p>
              <Actions>
                <Button variant="primary" onClick={() => setReader(true)}>
                  Yes, I do
                </Button>
                <Button onClick={() => setReader(false)}>No</Button>
              </Actions>
            </>
          )}

          {step === "input" && (
            <>
              <p>Choose any. Every way always works, whatever you choose.</p>
              <fieldset className="grid gap-1">
                <legend className="sr-only">Ways to use First Step</legend>
                {INPUT_WAYS.map((way) => (
                  <Check
                    key={way}
                    id={`setup-input-${way}`}
                    label={INPUT_LABELS[way]}
                    checked={settings.inputs.includes(way)}
                    onChange={(on) => toggleInput(way, on)}
                  />
                ))}
              </fieldset>
              <NextBack onNext={next} onBack={back} />
            </>
          )}

          {step === "speech" && (
            <>
              <Check id="setup-speak" label="Read aloud" checked={settings.speak} onChange={(on) => update({ speak: on })} />
              {voiceOut && <VoiceSelect id="setup-voice" />}
              <WordSlider id="setup-rate" label="Speed" value={settings.rate} words={speedWords} onChange={(v) => update({ rate: v })} />
              <WordSlider id="setup-pitch" label="Pitch" value={settings.pitch} words={pitchWords} onChange={(v) => update({ pitch: v })} />
              {voiceOut ? (
                <div>
                  <Button onClick={() => void speak("This is how I sound.", { rate: settings.rate })}>Hear it</Button>
                </div>
              ) : (
                <p className="text-ink-soft">This browser can&apos;t speak. Everything is written on screen too.</p>
              )}
              <NextBack onNext={next} onBack={back} />
            </>
          )}

          {step === "scenes" && (
            <>
              <p>The picture behind this box shows your choice. Moving scenes drift slowly. Still scenes never move. Step by step uses Next and Back buttons instead of scrolling.</p>
              <SceneChoice />
              <Labelled label="Motion">
                <ChoiceGroup label="Motion" value={settings.motion} options={MOTIONS} onChange={(v) => update({ motion: v })} />
              </Labelled>
              <NextBack onNext={next} onBack={back} />
            </>
          )}

          {step === "sound" && (
            <>
              <p>A soft chime when something is done. Sounds are never the only way to know what happened.</p>
              <Check
                id="setup-chime"
                label="Soft sounds"
                checked={settings.chime}
                onChange={(on) => {
                  update({ chime: on });
                  if (on) chime(settings.volume);
                }}
              />
              <Labelled label="Volume">
                <ChoiceGroup
                  label="Volume"
                  value={settings.volume}
                  options={VOLUMES}
                  onChange={(v) => {
                    update({ volume: v });
                    if (settings.chime) chime(v);
                  }}
                />
              </Labelled>
              <Check
                id="setup-haptics"
                label="Gentle buzz, on phones that can"
                checked={settings.haptics}
                onChange={(on) => {
                  update({ haptics: on });
                  if (on) buzz();
                }}
              />
              <NextBack onNext={next} onBack={back} />
            </>
          )}

          {step === "reading" && (
            <>
              <p>This text changes as you choose.</p>
              <Labelled label="Text size">
                <ChoiceGroup label="Text size" value={settings.textSize} options={TEXT_SIZES} onChange={(v) => update({ textSize: v })} />
              </Labelled>
              <Labelled label="Spacing">
                <ChoiceGroup label="Spacing" value={settings.spacing} options={SPACINGS} onChange={(v) => update({ spacing: v })} />
              </Labelled>
              <Labelled label="Contrast">
                <ChoiceGroup label="Contrast" value={settings.contrast} options={CONTRASTS} onChange={(v) => update({ contrast: v })} />
              </Labelled>
              <NextBack onNext={next} onBack={back} />
            </>
          )}

          {step === "focus" && (
            <>
              <p>Focus mode hides the menu and extras, so only the task is on screen. Settings stays reachable.</p>
              <Actions>
                <Button variant="primary" onClick={() => setFocus(true)}>
                  Yes, hide the rest
                </Button>
                <Button onClick={() => setFocus(false)}>No, show everything</Button>
              </Actions>
              <BackOnly onBack={back} />
            </>
          )}

          {step === "done" && (
            <>
              <p>You can change any of this in Settings, any time.</p>
              <Actions>
                <Button variant="primary" onClick={finish}>
                  Carry on
                </Button>
              </Actions>
              <BackOnly onBack={back} />
            </>
          )}

          {canTalk && (
            <div data-chrome>
              <VoiceButton listening={voice.listening} onClick={voice.toggle} />
            </div>
          )}
        </div>
      </div>
      <Announcer text={voice.spoken} />
    </div>
  );
}

function Actions({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-4">{children}</div>;
}

function NextBack({ onNext, onBack }: { onNext: () => void; onBack: () => void }) {
  return (
    <Actions>
      <Button variant="primary" onClick={onNext}>
        Next
      </Button>
      <Button variant="quiet" onClick={onBack}>
        Back
      </Button>
    </Actions>
  );
}

function BackOnly({ onBack }: { onBack: () => void }) {
  return (
    <div>
      <Button variant="quiet" onClick={onBack}>
        Back
      </Button>
    </div>
  );
}

function Labelled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-2">
      <p aria-hidden className="font-bold">
        {label}
      </p>
      <div>{children}</div>
    </div>
  );
}
