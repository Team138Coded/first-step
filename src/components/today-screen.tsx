"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { tasks } from "@/data";
import { view, type TodayAction, type TodayView } from "@/lib/engine/today";
import { useLessMotion, useSettings } from "@/lib/store/settings";
import { localDay, useToday } from "@/lib/store/today";
import { chime } from "@/lib/voice/chime";
import { parseCommand } from "@/lib/voice/commands";
import { cancelSpeech, speak } from "@/lib/voice/speak";
import { useCanListen, useVoiceLoop } from "@/lib/voice/use-voice";
import { Button } from "./button";
import { Piece, pieceShape } from "./piece";
import { Stage, type StageMove } from "./stage";
import { VoiceButton } from "./voice-button";

type Move = StageMove;

const CROSSFADE = { duration: 0.15 };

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
    const next = dispatch(action);
    if (!next) return;
    const nextView = view(next, tasks);
    if (action === "done" && v?.kind === "step" && settings.chime) chime(settings.volume);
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
    <div className="flex flex-1 flex-col">
      {/* The greeting is a placard pinned to the stage frame, not a label over the step. */}
      <div className="mx-auto w-full max-w-page px-6 pt-4 sm:px-12">
        <h1 className="paper-cut inline-flex min-h-10 items-center bg-paper px-4 font-stencil text-label font-bold text-on-paper uppercase [--notch:6px]">
          {v ? greeting(new Date().getHours()) + (settings.name ? `, ${settings.name}` : "") : "Today"}
        </h1>
      </div>
      {/* A no-break space on every other message makes a repeated line count as new. */}
      <p aria-live="polite" className="sr-only">
        {spoken.text}
        {spoken.n % 2 ? " " : ""}
      </p>

      {v && (
        <>
          {/* The paper stage: the current step as a live folded figure. Decorative; the words are below. */}
          <Stage
            // A smaller step keeps its key but changes its words, so the words name the figure.
            figureKey={v.kind === "step" ? `${v.key}/${v.text}` : v.kind}
            variant={v.kind === "step" ? v.shapeIndex : 1}
            move={move}
            reduce={reduce}
          />

          <div ref={stageRef} tabIndex={-1} className="relative mx-auto mt-2 w-full max-w-page px-6 outline-none sm:px-12">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={v.kind === "step" ? v.key : v.kind}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0, transition: reduce ? CROSSFADE : { duration: 0.35, delay: 0.25, ease: [0.23, 1, 0.32, 1] } }}
                exit={{ opacity: 0, transition: { duration: reduce ? 0.15 : 0.2 } }}
              >
                <PieceFor v={v} />
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Pushes the band to the bottom of a short page; keeps a gap above it on a long one. */}
          <div aria-hidden className="min-h-8 flex-1" />
          {/* The crank band: held at the bottom of the screen, always in the same place. */}
          <div className="sticky bottom-0 z-20 max-h-[55vh] overflow-y-auto border-t-2 border-ink bg-board pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto flex max-w-page flex-wrap items-center justify-between gap-x-6 gap-y-2 px-6 pt-3 sm:gap-y-3 sm:px-12 sm:pt-4">
            <div className="flex flex-wrap items-center gap-x-8 gap-y-2 sm:gap-y-3">
              {v.kind === "step" && (
                <>
                  <Button ref={primaryRef} variant="primary" onClick={() => answer("done")}>
                    I did it
                  </Button>
                  <Button onClick={() => answer("smaller")}>Make it smaller</Button>
                  <div className="flex flex-wrap gap-x-8">
                    <Button variant="quiet" onClick={() => answer("again")}>
                      Say it again
                    </Button>
                    <Button variant="quiet" onClick={() => answer("notNow")}>
                      Not now
                    </Button>
                  </div>
                </>
              )}
              {(v.kind === "finished" || v.kind === "rest") && (
                <Button ref={primaryRef} variant="primary" onClick={() => answer("start")}>
                  Find a next step
                </Button>
              )}
            </div>
            {canTalk && <VoiceButton className="ml-auto" listening={voice.listening} onClick={toggleTalk} />}
          </div>
          </div>
        </>
      )}
    </div>
  );
}

function PieceFor({ v }: { v: TodayView }) {
  if (v.kind === "step") {
    return (
      <Piece state="now" shape={pieceShape(v.shapeIndex)} className="min-w-0 flex-1">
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
      </Piece>
    );
  }
  const line = v.kind === "finished" ? v.line : v.kind === "rest" ? "That can wait." : "That's everything for today.";
  return (
    <Piece state={v.kind === "rest" ? "next" : "known"} shape={2} className="min-w-0 flex-1">
      {/* Quieter than a step: heading size, not step size. */}
      <span className="text-heading">{line}</span>
    </Piece>
  );
}
