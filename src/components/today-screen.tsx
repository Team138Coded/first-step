"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { HELPER_PLAIN, MOMENTS } from "@/data/story";
import { checkInNow, weekday } from "@/lib/engine/checkins";
import { answerCheckIn, due, levelChange, milestone, momentAfter, noteCheckIn, showMoment, shownToday, type CheckInAnswer } from "@/lib/engine/story";
import { view, type TodayAction, type TodayState, type TodayView } from "@/lib/engine/today";
import { useWeekPlan } from "@/lib/store/checkins";
import { useCourses } from "@/lib/store/courses";
import { useAllTasks } from "@/lib/store/library";
import { useLessMotion, useSettings } from "@/lib/store/settings";
import { useStory } from "@/lib/store/story";
import { localDay, useToday } from "@/lib/store/today";
import { chime } from "@/lib/voice/chime";
import { parseCommand } from "@/lib/voice/commands";
import { cancelSpeech, speak } from "@/lib/voice/speak";
import { useCanListen, useVoiceLoop } from "@/lib/voice/use-voice";
import { Button } from "./button";
import { DuskScene } from "./dusk-scene";
import { SAYINGS } from "./help-screen";
import { StoryMoment } from "./story-moment";
import { VoiceButton } from "./voice-button";
import type { WrenMood } from "./wren";

const CROSSFADE = { duration: 0.15 };
const HELP_LINE = "You can say done, make it smaller, not now, repeat, why, or stop. Every button does the same.";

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
      return "Nothing to start right now. That's okay.";
  }
}

/** Wren's line in the scene (story layer; the sheet below says everything plainly). */
function wrenLine(v: TodayView | undefined, enough: boolean): [string, WrenMood] {
  if (!v) return ["Nobody is in a hurry here.", "calm"];
  const evening = new Date().getHours() >= 20;
  if (enough || v.kind === "allDone") return ["Every lantern you lit today stays lit.", evening ? "sleepy" : "calm"];
  if (v.kind === "finished") return ["Look. A lantern just came on. That was you.", "cheering"];
  if (v.kind === "rest") return ["Nobody is in a hurry here.", "calm"];
  return v.first ? ["Shall we start with something small?", "curious"] : ["One hop at a time.", evening ? "sleepy" : "calm"];
}

export function TodayScreen() {
  const [state, dispatch] = useToday();
  const [log, updateLog] = useStory();
  const [settings] = useSettings();
  const [courses] = useCourses();
  const tasks = useAllTasks();
  const reduce = useLessMotion();
  const [spoken, setSpoken] = useState({ text: "", n: 0 });
  const [why, setWhy] = useState(false);
  const [help, setHelp] = useState(false);
  const [enough, setEnough] = useState(false);
  const lastAnswerAt = useRef(-Infinity); // so a first tap right after load always counts
  const focusPending = useRef(false);
  const readOnOpen = useRef(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const canTalk = useCanListen();
  const voice = useVoiceLoop({ onHeard, onProblem: (message) => tell(message, true) });
  // The app voice speaks by itself only when it is on and no screen reader is in use.
  const autoSpeak = settings.speak && !settings.screenReader;

  // Only read the clock in the browser: the server render has no saved state.
  const day = state ? localDay() : "";
  // Saved state from an earlier day waits for openToday to roll it over.
  const v = state && state.day === day ? view(state, tasks) : undefined;
  // One lantern per small thing ever done. Lanterns never go out.
  const lit = state ? stepsDone(state) : 0;
  /** A chapter (4 to 6) earned by finished small things and allowed by the story setting. */
  const chapterDue = (s: TodayState) => {
    const c = log && milestone(log, stepsDone(s), !!courses?.chosen.length);
    return c && log && due(log, c, day, settings.story) ? c : undefined;
  };

  // When the buttons change (a task ends, or a step comes back), focus the new primary action
  // as it mounts: the old one fades out first, so an effect would run too early.
  const primaryRef = useCallback((el: HTMLButtonElement | null) => {
    if (!el || !focusPending.current) return;
    focusPending.current = false;
    el.focus();
  }, []);

  // Clear the announcement once it has been read, so browsing the page doesn't meet it twice.
  useEffect(() => {
    if (!spoken.text) return;
    const timer = setTimeout(() => setSpoken((s) => ({ ...s, text: "" })), 5000);
    return () => clearTimeout(timer);
  }, [spoken.n, spoken.text]);

  // "Your next step", read aloud once when Today opens.
  useEffect(() => {
    if (!v || readOnOpen.current) return;
    readOnOpen.current = true;
    if (autoSpeak && v.kind === "step") void speak(announce("start", v), { rate: settings.rate });
  });

  // A level up or a kind reset since last time: a story moment, then remember the levels.
  useEffect(() => {
    if (!state || !log || state.day !== day) return;
    const change = levelChange(log, state);
    if (JSON.stringify(change.levels) === JSON.stringify(log.levels)) return;
    const show = change.moment && due(log, change.moment, day, settings.story) ? change.moment : undefined;
    updateLog((l) => ({ ...(show ? showMoment(l, show, day) : l), levels: change.levels }));
  }, [state, log, day, settings.story, updateLog]);

  // A chapter already earned when Today opens (or after a moment closes) shows next.
  useEffect(() => {
    if (!state || !log || log.showing || state.day !== day) return;
    const c = chapterDue(state);
    if (c) updateLog((l) => (l.showing ? l : showMoment(l, c, day)));
  });

  // The helper's check-ins: look now and once a minute. checkInNow keeps them to the plan,
  // never more a day and never inside the gap, however long Today stays open.
  const week = useWeekPlan();
  const gap = settings.checkins.gap;
  // No helper set up (no caregiver PIN yet) means no check-ins: nobody is waving.
  const checkinsOn = settings.share.checkins && settings.pinHash !== undefined;
  useEffect(() => {
    if (!checkinsOn || !week?.ok || !state) return;
    const look = () =>
      updateLog((l) => {
        if (l.showing) return l;
        const now = new Date();
        const d = localDay();
        const t = checkInNow(week.days[weekday(now)], now.getHours() * 60 + now.getMinutes(), shownToday(l, d), gap);
        return t === undefined ? l : noteCheckIn(l, d, now.getHours() * 60 + now.getMinutes());
      });
    look();
    const timer = setInterval(look, 60_000);
    return () => clearInterval(timer);
  }, [checkinsOn, week, gap, state === undefined, updateLog]); // eslint-disable-line react-hooks/exhaustive-deps

  function answerHelper(a: CheckInAnswer) {
    updateLog((l) => answerCheckIn(l, a));
    if (a === "wave") tell("You said hello to your helper.");
    if (a === "notNow") tell("Not now. That's fine.");
    if (a === "wait") tell("The check-in will wait here on Today.");
  }
  const plainHelper = settings.story !== "on";
  const waiting = log?.checkins?.day === day && log.checkins.answer === "wait" && !log.showing;

  // Leaving Today stops the voice mid-sentence rather than talking over the next page.
  useEffect(() => () => cancelSpeech(), []);

  /** Announce a line to screen readers, and say it aloud when the voice is on or the person is talking. */
  function tell(text: string, aloud = autoSpeak || voice.listening) {
    setSpoken((s) => ({ text, n: s.n + 1 }));
    if (aloud) void speak(text, { rate: settings.rate });
  }

  function answer(action: TodayAction) {
    // One tap, one answer: a double tap or a key bounce shouldn't skip a step.
    const now = performance.now();
    if (now - lastAnswerAt.current < 400) return;
    lastAnswerAt.current = now;

    const prev = state;
    const next = dispatch(action);
    if (!next || !prev) return;
    setWhy(false);
    setEnough(false);
    const nextView = view(next, tasks);
    if (action === "done" && v?.kind === "step" && settings.chime) chime(settings.volume);
    tell(announce(action, nextView));
    if (nextView.kind !== v?.kind) focusPending.current = true;

    // A chapter earned by this answer takes the place of the smaller moment, so only one shows.
    const small = momentAfter(prev, next, action);
    const m = (action === "done" && chapterDue(next)) || (small && log && due(log, small, day, settings.story) ? small : undefined);
    if (m) updateLog((l) => showMoment(l, m, day));
  }

  /** A spoken phrase: the same answers as the buttons, plus read it, why, help and stop. */
  function onHeard(alternatives: string[]) {
    const command = parseCommand(alternatives);
    if (!v) return;
    // The helper's check-in: yes or done says hello, not now says not now, anything else waits.
    if (log?.showing === "helper") {
      if (command === "again") return void speak(plainHelper ? HELPER_PLAIN.line : MOMENTS.helper.narration, { rate: settings.rate });
      return answerHelper(command === "notNow" ? "notNow" : command === "done" || command === "start" || command === "readIt" ? "wave" : "wait");
    }
    // A story moment is open: "again" plays it again, anything else skips it.
    if (log?.showing) {
      if (command === "again") {
        const m = MOMENTS[log.showing];
        return void speak(settings.reading === "easy" ? m.easy : m.narration, { rate: settings.rate });
      }
      updateLog((l) => ({ ...l, showing: undefined }));
      return tell(announce("start", v), true);
    }
    if (!command) return tell("Try saying done, smaller, not now, or help.", true);
    if (command === "stop") {
      voice.stop();
      cancelSpeech();
      return tell("Stopped listening.", false);
    }
    if (command === "help") {
      setHelp(true);
      return tell(HELP_LINE, true);
    }
    if (command === "readIt" || (command === "start" && v.kind === "step")) return tell(announce("start", v), true);
    if (command === "why") {
      if (v.kind !== "step") return tell(announce("start", v), true);
      setWhy(true);
      return tell(v.why, true);
    }
    if (v.kind === "step") return answer(command === "start" ? "again" : command);
    // After a task: "done", "next", "start" or "not now" all mean find the next small thing.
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

  const [line, mood] = wrenLine(v, enough);

  return (
    <div className="flex flex-1 flex-col">
      <DuskScene
        lit={lit}
        mood={mood}
        idle={!reduce}
        listening={voice.listening}
        bubble={settings.story !== "off" && v ? line : undefined}
      />
      {/* A no-break space on every other message makes a repeated line count as new. */}
      <p aria-live="polite" className="sr-only">
        {spoken.text}
        {spoken.n % 2 ? " " : ""}
      </p>

      <div
        ref={sheetRef}
        tabIndex={-1}
        className="relative z-10 -mt-5 flex flex-1 flex-col rounded-t-[var(--radius-lg)] bg-card px-5 pt-6 pb-8 outline-none shadow-[0_-4px_16px_var(--shadow-ink)] sm:px-8"
      >
        <div className="mx-auto w-full max-w-page">
          {v && (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={enough ? "enough" : v.kind === "step" ? v.key : v.kind}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0, transition: reduce ? CROSSFADE : { duration: 0.3, ease: [0.4, 0, 0.2, 1] } }}
                exit={{ opacity: 0, transition: CROSSFADE }}
                className="flex flex-col gap-5"
              >
                {enough ? (
                  <Rest
                    heading="That's enough for now."
                    body="Your lanterns stay lit. Come back whenever you like."
                    action={<Button ref={primaryRef} variant="primary" onClick={() => setEnough(false)}>Another small thing</Button>}
                  />
                ) : v.kind === "step" ? (
                  <Step
                    v={v}
                    why={why}
                    help={help}
                    primaryRef={primaryRef}
                    onAnswer={answer}
                    onWhy={() => setWhy((w) => !w)}
                    onHelp={() => setHelp((h) => !h)}
                  />
                ) : v.kind === "finished" ? (
                  <Rest
                    heading={v.line}
                    body="A lantern is lit for every small thing you did."
                    action={
                      <div className="flex flex-col gap-3 sm:flex-row">
                        <Button ref={primaryRef} variant="primary" onClick={() => answer("start")}>Another small thing</Button>
                        <Button onClick={() => setEnough(true)}>That&apos;s enough for now</Button>
                      </div>
                    }
                  />
                ) : v.kind === "rest" ? (
                  <Rest
                    heading="That can wait."
                    action={<Button ref={primaryRef} variant="primary" onClick={() => answer("start")}>Another small thing</Button>}
                  />
                ) : (
                  <Rest
                    heading="Nothing to start right now. That's okay."
                    action={<Link href="/tasks" className="inline-flex min-h-12 items-center font-bold text-accent underline decoration-2 underline-offset-4">See your tasks</Link>}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          )}
          {waiting && (
            <div className="mt-6 flex flex-col gap-2 rounded-[var(--radius-card)] bg-sky px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p>Your helper&apos;s check-in is waiting.</p>
              <div className="flex flex-wrap gap-x-4">
                <Button variant="quiet" onClick={() => answerHelper("wave")}>
                  {plainHelper ? "Say hello" : "Wave back"}
                </Button>
                <Button variant="quiet" onClick={() => answerHelper("notNow")}>
                  Not now
                </Button>
              </div>
            </div>
          )}
          {canTalk && v && (
            <div className="mt-6">
              <VoiceButton listening={voice.listening} onClick={toggleTalk} />
            </div>
          )}
        </div>
      </div>
      {log?.showing === "helper" ? (
        <StoryMoment
          id="helper"
          plain={plainHelper ? HELPER_PLAIN : undefined}
          // Escape means "not yet": the check-in waits on Today.
          onClose={() => answerHelper("wait")}
          choices={[
            { label: plainHelper ? "Say hello" : "Wave back", onChoose: () => answerHelper("wave") },
            { label: plainHelper ? "Later" : "Wait", onChoose: () => answerHelper("wait") },
            { label: "Not now", onChoose: () => answerHelper("notNow") },
          ]}
        />
      ) : (
        log?.showing && <StoryMoment id={log.showing} onClose={() => updateLog((l) => ({ ...l, showing: undefined }))} />
      )}
    </div>
  );
}

/** Every small thing ever done, across all tasks. */
const stepsDone = (s: TodayState) => Object.values(s.practice).reduce((a, b) => a + b, 0);

function Rest({ heading, body, action }: { heading: string; body?: string; action: React.ReactNode }) {
  return (
    <>
      <h1 className="text-step font-bold text-balance">{heading}</h1>
      {body && <p className="text-ink-muted">{body}</p>}
      <div>{action}</div>
    </>
  );
}

function Step({
  v,
  why,
  help,
  primaryRef,
  onAnswer,
  onWhy,
  onHelp,
}: {
  v: Extract<TodayView, { kind: "step" }>;
  why: boolean;
  help: boolean;
  primaryRef: React.Ref<HTMLButtonElement>;
  onAnswer: (a: TodayAction) => void;
  onWhy: () => void;
  onHelp: () => void;
}) {
  return (
    <>
      <div className="flex items-center gap-4">
        <ProgressRing place={v.place} of={v.of} />
        <div className="min-w-0">
          <h1 className="text-label font-bold text-ink-muted">{v.first ? "Your first step" : "Your next step"}</h1>
          <p className="font-bold">{v.task.name}</p>
          <p className="text-label text-ink-muted">
            Step {Math.min(v.place, v.of)} of {v.of}
          </p>
        </div>
      </div>
      {/* "Repeat" changes only the words, so only the words crossfade. */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.p key={v.text} className="text-step font-bold text-balance" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={CROSSFADE}>
          {v.text}
        </motion.p>
      </AnimatePresence>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button ref={primaryRef} variant="primary" onClick={() => onAnswer("done")}>
          Done
        </Button>
        <Button onClick={() => onAnswer("smaller")}>Make it smaller</Button>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-1">
        <Button variant="quiet" onClick={() => onAnswer("notNow")}>
          Not now
        </Button>
        <Button variant="quiet" onClick={() => onAnswer("again")}>
          Repeat
        </Button>
        <Button variant="quiet" aria-expanded={help} onClick={onHelp}>
          Help
        </Button>
        <Button variant="quiet" aria-expanded={why} onClick={onWhy}>
          Why this step?
        </Button>
      </div>
      {why && <p className="rounded-[var(--radius-card)] bg-lavender px-4 py-3">{v.why}</p>}
      {help && (
        <div className="rounded-[var(--radius-card)] bg-sky px-4 py-3">
          <h2 className="font-bold">What you can do</h2>
          <ul className="mt-1">
            {SAYINGS.slice(0, 5).map(([say, does]) => (
              <li key={say}>
                <span className="font-bold">{say}:</span> {does}
              </li>
            ))}
          </ul>
          <p className="mt-1">With Talk on, you can say these words instead of pressing.</p>
        </div>
      )}
    </>
  );
}

/** DESIGN.md 5: 8px accent ring on a pastel track. Decorative; "Step 3 of 7" beside it is the text. */
function ProgressRing({ place, of }: { place: number; of: number }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const shown = Math.min(place, of);
  return (
    <div aria-hidden className="relative h-16 w-16 shrink-0">
      <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false" className="h-16 w-16 -rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" stroke="var(--lavender)" strokeWidth="8" />
        <circle cx="32" cy="32" r={r} fill="none" stroke="var(--accent)" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(c * shown) / of} ${c}`} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-label font-bold">{shown}</span>
    </div>
  );
}
