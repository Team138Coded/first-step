"use client";

import { AnimatePresence, motion, type Variants } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { tasks } from "@/data";
import { view, type TodayAction, type TodayView } from "@/lib/engine/today";
import { useLessMotion, useSettings } from "@/lib/store/settings";
import { localDay, useToday } from "@/lib/store/today";
import { chime } from "@/lib/voice/chime";
import { parseCommand } from "@/lib/voice/commands";
import { cancelSpeech, speak } from "@/lib/voice/speak";
import { useCanListen, useVoiceLoop } from "@/lib/voice/use-voice";
import { Pebble } from "./pebble";
import { STONE_RADIUS, Stone, stoneShape } from "./stone";
import { VoiceButton } from "./voice-button";

type Move = "done" | "smaller" | "swap";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const CROSSFADE = { duration: 0.15 };

/**
 * DESIGN.md motion, only ever in answer to the person:
 * I did it: the stone settles (1, 0.97, 1 over 180ms) and the next slides in from the right (350ms).
 * Make it smaller: the stone gently divides into a smaller one (300ms).
 * Reduced motion: a 150ms crossfade for everything.
 */
function stoneVariants(reduce: boolean): Variants {
  return {
    enter: (m: Move) =>
      reduce || m === "swap" ? { opacity: 0 } : m === "done" ? { opacity: 0, x: 64 } : { opacity: 0, scale: 0.86 },
    center: (m: Move) => ({
      opacity: 1,
      x: 0,
      scale: 1,
      transition: reduce
        ? CROSSFADE
        : m === "done"
          ? { duration: 0.35, delay: 0.18, ease: EASE_OUT }
          : m === "smaller"
            ? { duration: 0.3, delay: 0.06, ease: EASE_OUT }
            : { duration: 0.2 },
    }),
    exit: (m: Move) =>
      reduce
        ? { opacity: 0, transition: CROSSFADE }
        : m === "done"
          ? {
              scale: [1, 0.97, 1],
              opacity: [1, 1, 0],
              // One ease per segment: a single ease would stretch across all keyframes and fade the stone mid-settle.
              transition: { duration: 0.42, times: [0, 0.43, 1], ease: [EASE_OUT, EASE_OUT] },
            }
          : m === "smaller"
            ? { opacity: 0, scale: 0.92, transition: { duration: 0.3, ease: EASE_OUT } }
            : { opacity: 0, transition: { duration: 0.2 } },
  };
}

/** What the screen reader hears; the same words the screen shows. */
function announce(action: TodayAction, v: TodayView): string {
  switch (v.kind) {
    case "step":
      if (action === "smaller") return `Let's make that smaller. ${v.text}.`;
      if (action === "again") return `${v.text}.`;
      return `${v.first ? "Your first step is" : "Your next step is"}: ${v.text}.`;
    case "finished":
      return v.line;
    case "rest":
      return "That can wait.";
    case "allDone":
      return "That's everything for today.";
  }
}

function greeting(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function TodayScreen() {
  const [state, dispatch] = useToday();
  const reduce = useLessMotion();
  const [move, setMove] = useState<Move>("swap");
  const [ripple, setRipple] = useState({ n: 0, shape: 0 });
  const [spoken, setSpoken] = useState({ text: "", n: 0 });
  const lastAnswerAt = useRef(-Infinity); // so a first tap right after load always counts
  const focusPending = useRef(false);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [settings] = useSettings();
  const canTalk = useCanListen();
  const voice = useVoiceLoop({ onHeard, onProblem: (message) => tell(message, true) });

  // Saved state from an earlier day waits for openToday to roll it over.
  const v = state && state.day === localDay() ? view(state, tasks) : undefined;

  // When the buttons change (a task ends, or a step comes back), keep focus on the new primary action.
  useEffect(() => {
    if (!focusPending.current) return;
    focusPending.current = false;
    (primaryRef.current ?? stageRef.current)?.focus();
  });

// Clear the announcement once it has been read, so browsing the page doesn't meet it twice.
  useEffect(() => {
    if (!spoken.text) return;
    const timer = setTimeout(() => setSpoken((s) => ({ ...s, text: "" })), 5000);
    return () => clearTimeout(timer);
  }, [spoken.n, spoken.text]);

  // Leaving Today stops the voice mid-sentence rather than talking over the next page.
  useEffect(() => () => cancelSpeech(), []);

  /** Announce a line to screen readers, and say it aloud when voice is on or the person is talking. */
  function tell(text: string, aloud = settings.speak || voice.listening) {
    setSpoken((s) => ({ text, n: s.n + 1 }));
    if (aloud) void speak(text, { rate: settings.rate });
  }

  function answer(action: TodayAction) {
    // One tap, one answer: a double tap or a key bounce shouldn't skip a step.
    const now = performance.now();
    if (now - lastAnswerAt.current < 400) return;
    lastAnswerAt.current = now;

    setMove(action === "done" ? "done" : action === "smaller" ? "smaller" : "swap");
    if (action === "done" && v?.kind === "step") setRipple((r) => ({ n: r.n + 1, shape: v.shapeIndex }));
    const next = dispatch(action);
    if (!next) return;
    const nextView = view(next, tasks);
    if (action === "done" && v?.kind === "step" && settings.chime) chime();
    tell(announce(action, nextView));
    if (nextView.kind !== v?.kind) focusPending.current = true;
  }

  /** A spoken phrase: the same four answers as the buttons, plus "read it" and "stop". */
  function onHeard(alternatives: string[]) {
    const command = parseCommand(alternatives);
    if (!v) return;
    if (!command) return tell("Try saying done, smaller, again, or not now.", true);
    if (command === "stop") {
      voice.stop();
      cancelSpeech();
      return tell("Stopped listening.", false);
    }
    if (command === "readIt") return tell(announce("start", v), true);
    if (v.kind === "step") return answer(command);
    // After a task: "done", "next" or "not now" all mean find the next step.
    if (v.kind !== "allDone" && command !== "again") return answer("start");
    tell(announce("start", v), true);
  }

  function toggleTalk() {
    if (voice.listening) {
      voice.stop();
      cancelSpeech();
      tell("Stopped listening.", false);
      return;
    }
    // Say where things are first; listening starts once that line has been spoken.
    if (v) tell(announce("start", v), true);
    void voice.start();
  }

  return (
    <div className="mx-auto w-full max-w-page px-6 pt-2 pb-12 sm:px-12">
      <h1 className="text-small text-ink-soft">{v ? greeting(new Date().getHours()) + (settings.name ? `, ${settings.name}` : "") : "Today"}</h1>
      {/* A no-break space on every other message makes a repeated line count as new. */}
      <p aria-live="polite" className="sr-only">
        {spoken.text}
        {spoken.n % 2 ? " " : ""}
      </p>

      {v && (
        <>
          <div ref={stageRef} tabIndex={-1} className="relative mt-4 outline-none">
            {ripple.n > 0 && !reduce && (
              <motion.span
                key={ripple.n}
                aria-hidden
                className={`pointer-events-none absolute inset-x-0 inset-y-[24px] mx-auto w-[min(calc(100%-48px),28rem)] border-[1.5px] border-lagoon ${STONE_RADIUS[stoneShape(ripple.shape)]}`}
                initial={{ opacity: 0.6, scale: 1 }}
                animate={{ opacity: 0, scale: 1.18 }}
                transition={{ duration: 0.5, ease: EASE_OUT }}
              />
            )}
            <AnimatePresence mode="popLayout" initial={false} custom={move}>
              <motion.div
                key={v.kind === "step" ? v.key : v.kind}
                custom={move}
                variants={stoneVariants(reduce)}
                initial="enter"
                animate="center"
                exit="exit"
                className="flex justify-center"
              >
                <StoneFor v={v} />
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
          <div className="flex flex-col items-start gap-4">
            {v.kind === "step" && (
              <>
                <Pebble ref={primaryRef} variant="primary" onClick={() => answer("done")}>
                  I did it
                </Pebble>
                <Pebble onClick={() => answer("smaller")}>Make it smaller</Pebble>
                <div className="-ml-5 flex flex-wrap gap-x-2">
                  <Pebble variant="quiet" onClick={() => answer("again")}>
                    Say it again
                  </Pebble>
                  <Pebble variant="quiet" onClick={() => answer("notNow")}>
                    Not now
                  </Pebble>
                </div>
              </>
            )}
            {(v.kind === "finished" || v.kind === "rest") && (
              <Pebble ref={primaryRef} variant="primary" onClick={() => answer("start")}>
                Find a next step
              </Pebble>
            )}
          </div>
          {canTalk && <VoiceButton className="ml-auto" listening={voice.listening} onClick={toggleTalk} />}
          </div>
        </>
      )}
    </div>
  );
}

function StoneFor({ v }: { v: TodayView }) {
  if (v.kind === "step") {
    return (
      <Stone state="now" shape={stoneShape(v.shapeIndex)} className="min-w-0 flex-1">
        <span>
          <span className="sr-only">{v.first ? "Your first step: " : "Your next step: "}</span>
          {/* "Say it again" changes only the words, so only the words crossfade. */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={v.text}
              className="block"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={CROSSFADE}
            >
              {v.text}
            </motion.span>
          </AnimatePresence>
        </span>
      </Stone>
    );
  }
  const line = v.kind === "finished" ? v.line : v.kind === "rest" ? "That can wait." : "That's everything for today.";
  return (
    <Stone state={v.kind === "rest" ? "next" : "known"} shape={2} className="min-w-0 flex-1">
      {/* Quieter than a step: heading size, not step size. */}
      <span className="text-heading">{line}</span>
    </Stone>
  );
}
