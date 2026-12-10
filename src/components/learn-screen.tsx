"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { topics, warmup } from "@/data";
import {
  afterLesson,
  afterWarmup,
  lessonMoments,
  nextFormat,
  openedDoor,
  planLesson,
  type CheckAnswer,
  type LessonPlan,
} from "@/lib/engine/learn";
import { noteFormat } from "@/lib/engine/recommend";
import type { Check, Format, Lesson, Topic } from "@/lib/engine/types";
import { FORMAT_LABEL, isFormat, isLesson, isLevel } from "@/lib/lesson";
import { type CachedLesson, type LearnState, lessonKey, useLearn } from "@/lib/store/learn";
import { useLessMotion, useSettings } from "@/lib/store/settings";
import { normalize, parseCommand } from "@/lib/voice/commands";
import { cancelSpeech, speak } from "@/lib/voice/speak";
import { useCanListen, useVoiceLoop } from "@/lib/voice/use-voice";
import { Button } from "./button";
import { Card } from "./card";
import { DuskScene } from "./dusk-scene";
import { VoiceButton } from "./voice-button";
import type { WrenMood } from "./wren";

type Run = { plan: LessonPlan; lesson: Lesson; index: number; simpler: boolean; answers: CheckAnswer[] };
type Door = { topic: Topic; from: Topic };

type Stage =
  | { kind: "warmup"; index: number }
  | { kind: "intro"; plan: LessonPlan }
  | { kind: "loading"; plan: LessonPlan }
  | { kind: "idea"; run: Run }
  | { kind: "check"; run: Run }
  | { kind: "reply"; run: Run; fits: boolean }
  | { kind: "end"; door?: Door }
  | { kind: "allKnown" };

const topicOf = (id: string) => topics.find((t) => t.id === id)!;
const lower = (name: string) => name.charAt(0).toLowerCase() + name.slice(1);
const spokenOptions = (options: string[]) =>
  options.length === 2 ? `${options[0]}, or ${options[1]}.` : `${options.slice(0, -1).join(", ")}, or ${options.at(-1)}.`;

function firstStage(learn: LearnState, preferFormat?: Format): Stage {
  if (!learn.warmupDone) return { kind: "warmup", index: 0 };
  const plan = planLesson(topics, learn.mastery, learn.formats, learn.nextTopic, preferFormat);
  return plan ? { kind: "intro", plan } : { kind: "allKnown" };
}

/** The one line that describes a stage: shown, announced, and spoken. */
function lineFor(stage: Stage): string {
  switch (stage.kind) {
    case "warmup": {
      const item = warmup[stage.index];
      return `${item.question} ${spokenOptions(item.options)}`;
    }
    case "intro":
      return `Today: ${topicOf(stage.plan.topicId).name}. ${FORMAT_LABEL[stage.plan.format]}.`;
    case "loading":
      return "Getting your lesson ready.";
    case "idea": {
      const idea = stage.run.lesson.ideas[stage.run.index];
      return stage.run.simpler ? idea.simpler : idea.text;
    }
    case "check": {
      const { check } = stage.run.lesson.ideas[stage.run.index];
      return `${check.question} ${spokenOptions(check.options)}`;
    }
    case "reply":
      return stage.fits ? "That's it." : `Let's look at it another way. ${stage.run.lesson.ideas[stage.run.index].simpler}`;
    case "end":
      return stage.door
        ? `That's today's lesson. Since you know ${lower(stage.door.from.name)} well, want to see ${lower(stage.door.topic.name)}?`
        : "That's today's lesson.";
    case "allKnown":
      return "Everything here feels familiar now.";
  }
}

/** Which option a spoken phrase names, if any ("a fish", "fish", "the second one" is not attempted). */
function heardOption(alternatives: string[], options: string[]): number | undefined {
  const names = options.map((o) => normalize(o).replace(/^(a|an|the) /, ""));
  for (const heard of alternatives) {
    const text = ` ${normalize(heard)} `;
    const i = names.findIndex((name) => text.includes(` ${name} `));
    if (i !== -1) return i;
  }
  return undefined;
}

async function loadLesson(plan: LessonPlan, saved: LearnState, keep: (key: string, got: CachedLesson) => void): Promise<CachedLesson> {
  const key = lessonKey(plan.topicId, plan.level, plan.format);
  if (saved.lessons[key]) return saved.lessons[key];
  try {
    const query = new URLSearchParams({ topic: plan.topicId, level: String(plan.level), format: plan.format });
    const res = await fetch(`/api/lesson?${query}`, { signal: AbortSignal.timeout(40_000) });
    const data: unknown = await res.json();
    if (res.ok && typeof data === "object" && data !== null) {
      const { lesson, level, format, source } = data as Record<string, unknown>;
      if (isLesson(lesson) && isLevel(level) && isFormat(format)) {
        const got = { lesson, level, format };
        if (source === "claude") keep(key, got); // hand-written lessons are already in the app
        return got;
      }
    }
  } catch {
    // offline or the server is down: the hand-written lesson below still works
  }
  const { fallbackLesson } = await import("@/data/lessons");
  return fallbackLesson(plan.topicId, plan.level, plan.format)!;
}

export function LearnScreen() {
  const [learn, update] = useLearn();
  const [settings] = useSettings();
  const reduce = useLessMotion();
  const favourite = settings.format === "notice" ? undefined : settings.format;
  const canTalk = useCanListen();
  const [chosen, setStage] = useState<Stage | undefined>(undefined);
  const [spoken, setSpoken] = useState({ text: "", n: 0 });
  const actionsRef = useRef<HTMLDivElement>(null);
  const focusPending = useRef(false);
  const voice = useVoiceLoop({ onHeard, onProblem: (message) => tell(message, true), understands: (alts) => parseCommand(alts) !== undefined || heardOption(alts, optionsNow() ?? []) !== undefined });

  const stage = chosen ?? (learn ? firstStage(learn, favourite) : undefined);

  useEffect(() => () => cancelSpeech(), []);

  // Arriving: read the first question or idea aloud, as each later one is (go).
  const readFirst = useRef(true);
  useEffect(() => {
    if (!stage || !readFirst.current) return;
    readFirst.current = false;
    tell(lineFor(stage), settings.speak && !settings.screenReader); // a screen reader reads it instead
    // Once, when the first stage is known; later stages are read by go().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  // Clear the announcement once it has been read, so browsing the page doesn't meet it twice.
  useEffect(() => {
    if (!spoken.text) return;
    const timer = setTimeout(() => setSpoken((s) => ({ ...s, text: "" })), 5000);
    return () => clearTimeout(timer);
  }, [spoken.n, spoken.text]);


  // Each new stage puts focus on its first action, so keyboard users never hunt for it.
  useEffect(() => {
    if (!focusPending.current) return;
    focusPending.current = false;
    actionsRef.current?.querySelector("button")?.focus();
  });

  function tell(text: string, aloud = settings.speak || voice.listening) {
    setSpoken((s) => ({ text, n: s.n + 1 }));
    if (aloud) void speak(text, { rate: settings.rate });
  }

  function go(next: Stage) {
    setStage(next);
    focusPending.current = true;
    tell(lineFor(next));
  }

  // ---- getting to know you ----
  function warmupAnswer(index: number | undefined) {
    if (stage?.kind !== "warmup" || !learn) return;
    const item = warmup[stage.index];
    let mastery = learn.mastery;
    if (index !== undefined) mastery = afterWarmup(mastery, item.topicId, index === item.answer);
    const done = index === undefined || stage.index + 1 >= warmup.length;
    const next = { ...learn, mastery, warmupDone: done };
    update(() => next);
    go(done ? firstStage(next, favourite) : { kind: "warmup", index: stage.index + 1 });
  }

  // ---- the lesson ----
  async function start(plan: LessonPlan) {
    if (!learn) return;
    update((s) => ({ ...s, formats: noteFormat(s.formats, plan.format, false) }));
    go({ kind: "loading", plan });
    const got = await loadLesson(plan, learn, (key, c) => update((s) => ({ ...s, lessons: { ...s.lessons, [key]: c } })));
    go({ kind: "idea", run: { plan: { ...plan, level: got.level, format: got.format }, lesson: got.lesson, index: 0, simpler: false, answers: [] } });
  }

  function advance(run: Run, answer: CheckAnswer) {
    const answers = [...run.answers, answer];
    if (run.index + 1 < run.lesson.ideas.length) {
      go({ kind: "idea", run: { ...run, index: run.index + 1, simpler: false, answers } });
      return;
    }
    if (!learn) return;
    const { topicId, format } = run.plan;
    const mastery = afterLesson(learn.mastery, topicId, lessonMoments(answers));
    const door = openedDoor(topics, learn.mastery, mastery, topicId);
    update((s) => ({ ...s, mastery, formats: noteFormat(s.formats, format, true), nextTopic: undefined }));
    go({ kind: "end", door });
  }

  function answerCheck(run: Run, index: number) {
    const fits = index === run.lesson.ideas[run.index].check.answer;
    go({ kind: "reply", run, fits });
  }

  function nextLesson(topicId?: string) {
    if (!learn) return;
    if (topicId) update((s) => ({ ...s, nextTopic: topicId }));
    const plan = planLesson(topics, learn.mastery, learn.formats, topicId, favourite);
    go(plan ? { kind: "intro", plan } : { kind: "allKnown" });
  }

  // ---- voice: the same actions as the buttons ----
  /** The answers on screen now (a warm-up question or a check), if any. */
  function optionsNow(): Check["options"] | undefined {
    if (stage?.kind === "warmup") return warmup[stage.index].options;
    return stage?.kind === "check" ? stage.run.lesson.ideas[stage.run.index].check.options : undefined;
  }

  const missed = useRef(false);
  function onHeard(alternatives: string[]) {
    if (!stage) return;
    const missedBefore = missed.current;
    missed.current = false;
    const command = parseCommand(alternatives);
    if (command === "stop") {
      voice.stop();
      cancelSpeech();
      return tell("Stopped listening.", false);
    }
    if (command === "readIt") return tell(lineFor(stage), true);

    const options = optionsNow();
    const picked = options && heardOption(alternatives, options);
    if (picked !== undefined) return stage.kind === "warmup" ? warmupAnswer(picked) : stage.kind === "check" && answerCheck(stage.run, picked);

    const forward = command === "done";
    const easier = command === "again" || command === "smaller";
    const skip = command === "notNow";
    if (stage.kind === "warmup" && skip) return warmupAnswer(undefined);
    if (stage.kind === "intro" && forward) return void start(stage.plan);
    if (stage.kind === "intro" && (easier || skip)) return go({ kind: "intro", plan: { ...stage.plan, format: nextFormat(topicOf(stage.plan.topicId), stage.plan.format) } });
    if (stage.kind === "idea" && forward) return go({ kind: "check", run: stage.run });
    if (stage.kind === "idea" && easier) return go({ kind: "idea", run: { ...stage.run, simpler: true } });
    if (stage.kind === "idea" && skip) return advance(stage.run, "skipped");
    if (stage.kind === "check" && skip) return advance(stage.run, "skipped");
    if (stage.kind === "reply" && (forward || skip)) return advance(stage.run, stage.fits ? "fits" : "other");
    if (stage.kind === "end" && forward) return nextLesson(stage.door?.topic.id);
    if (easier) return tell(lineFor(stage), true);
    tell("Try saying next, another way, or read it.", !missedBefore); // said once, then only shown
    missed.current = true;
  }

  function toggleTalk() {
    if (voice.listening) {
      voice.stop();
      cancelSpeech();
      return tell("Stopped listening.", false);
    }
    if (stage) tell(lineFor(stage), true);
    void voice.start();
  }

  if (!stage) return <Frame spoken={spoken} />;

  return (
    <Frame spoken={spoken}>
      {/* The dusk scene (DESIGN.md 10): a lantern for each idea done in this lesson. Decorative; the sheet below says everything. */}
      <DuskScene {...sceneFor(stage)} short idle={!reduce} listening={voice.listening} className="-mx-6 w-auto sm:-mx-12" />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={stageKey(stage)}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0.15 : 0.2 }}
        >
          <StageView stage={stage} />
        </motion.div>
      </AnimatePresence>

      <div aria-hidden className="min-h-8 flex-1" />
      {/* The crank band: held at the bottom of the screen, always in the same place. */}
      <div className="sticky bottom-0 z-20 -mx-6 flex max-h-[55vh] flex-wrap items-center justify-between gap-x-6 gap-y-3 overflow-y-auto border-t-2 border-ink bg-board px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:-mx-12 sm:px-12">
        <div ref={actionsRef} data-actions className="flex flex-wrap items-center gap-x-8 gap-y-3">
          <Actions
            stage={stage}
            onWarmup={warmupAnswer}
            onStart={(plan) => void start(plan)}
            onOtherFormat={(plan) => go({ kind: "intro", plan: { ...plan, format: nextFormat(topicOf(plan.topicId), plan.format) } })}
            onTryOne={(run) => go({ kind: "check", run })}
            onReadIt={() => tell(lineFor(stage), true)}
            onAnotherWay={(run) => go({ kind: "idea", run: { ...run, simpler: true } })}
            onSkip={(run) => advance(run, "skipped")}
            onAnswer={answerCheck}
            onNext={(run, fits) => advance(run, fits ? "fits" : "other")}
            onNextLesson={nextLesson}
          />
        </div>
        {canTalk && <VoiceButton className="ml-auto" listening={voice.listening} onClick={toggleTalk} />}
      </div>
    </Frame>
  );
}

/** Every lantern on the branch: the scene shows as many as it has. */
const ALL_LIT = 99;

/** Wren and the lanterns for a stage: curious while learning, cheering when an answer fits, calm when it doesn't. */
function sceneFor(stage: Stage): { lit: number; mood: WrenMood } {
  switch (stage.kind) {
    case "idea":
    case "check":
      return { lit: stage.run.index, mood: "curious" };
    case "reply":
      return { lit: stage.run.index + (stage.fits ? 1 : 0), mood: stage.fits ? "cheering" : "calm" };
    case "end":
    case "allKnown":
      return { lit: ALL_LIT, mood: "cheering" };
    case "warmup":
      return { lit: 0, mood: "curious" };
    default:
      return { lit: 0, mood: "calm" };
  }
}

function stageKey(stage: Stage): string {
  if ("run" in stage) return `${stage.kind}/${stage.run.index}/${stage.run.simpler}`;
  if (stage.kind === "warmup") return `warmup/${stage.index}`;
  return stage.kind;
}

function Frame({ spoken, children }: { spoken: { text: string; n: number }; children?: React.ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-page flex-1 flex-col px-6 pt-2 sm:px-12">
      <h1 className="pt-6 text-display font-bold">Learn</h1>
      {/* A no-break space on every other message makes a repeated line count as new. */}
      <p aria-live="polite" className="sr-only">
        {spoken.text}
        {spoken.n % 2 ? " " : ""}
      </p>
      {children}
    </div>
  );
}

/** One card, one thing: the question, the idea, or the quiet reply. */
function StageView({ stage }: { stage: Stage }) {
  const words = (text: string, quiet = false) => (
    <span className={quiet ? "text-heading" : "block text-left text-heading font-normal leading-snug"}>{text}</span>
  );
  switch (stage.kind) {
    case "warmup":
      return (
        <>
          <p className="mt-4 text-ink-soft">Getting to know you. Any answer is fine.</p>
          <Card className="mt-2">
            {words(warmup[stage.index].question)}
          </Card>
        </>
      );
    case "intro":
      return (
        <>
          <p className="mt-4 text-ink-soft">{FORMAT_LABEL[stage.plan.format]}</p>
          <Card className="mt-2">
            <span className="text-step font-bold">{topicOf(stage.plan.topicId).name}</span>
          </Card>
        </>
      );
    case "loading":
      return (
        <Card ahead className="mt-10">
          {words("Getting your lesson ready.", true)}
        </Card>
      );
    case "idea":
    case "check":
    case "reply": {
      const { run } = stage;
      const idea = run.lesson.ideas[run.index];
      const text =
        stage.kind === "idea" ? (run.simpler ? idea.simpler : idea.text) : stage.kind === "check" ? idea.check.question : stage.fits ? "That's it." : idea.simpler;
      return (
        <>
          <Dots index={run.index} total={run.lesson.ideas.length} />
          {stage.kind === "reply" && !stage.fits && <p className="mt-2 text-ink-soft">Let&apos;s look at it another way.</p>}
          <Card className="mt-2">
            {words(text)}
          </Card>
        </>
      );
    }
    case "end":
      return (
        <>
          <Card className="mt-10">
            {words("That's today's lesson.", true)}
          </Card>
          {stage.door && (
            <p className="mt-6 max-w-prose">
              Since you know {lower(stage.door.from.name)} well, want to see {lower(stage.door.topic.name)}?
            </p>
          )}
        </>
      );
    case "allKnown":
      return (
        <Card className="mt-10">
          {words("Everything here feels familiar now.", true)}
        </Card>
      );
  }
}

/** Quiet progress: filled for where you've been, outlined for what's next. Not a score. */
function Dots({ index, total }: { index: number; total: number }) {
  return (
    <div className="mt-4">
      <p className="sr-only">
        Idea {index + 1} of {total}
      </p>
      <div aria-hidden className="flex gap-2">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={`size-3 rounded-full border-2 border-ink-soft ${i <= index ? "bg-ink-soft" : ""}`} />
        ))}
      </div>
    </div>
  );
}

type ActionProps = {
  stage: Stage;
  onWarmup: (index: number | undefined) => void;
  onStart: (plan: LessonPlan) => void;
  onOtherFormat: (plan: LessonPlan) => void;
  onTryOne: (run: Run) => void;
  onReadIt: () => void;
  onAnotherWay: (run: Run) => void;
  onSkip: (run: Run) => void;
  onAnswer: (run: Run, index: number) => void;
  onNext: (run: Run, fits: boolean) => void;
  onNextLesson: (topicId?: string) => void;
};

/** Exactly one primary action per stage. Options are equal, quiet choices: none is marked. */
function Actions(p: ActionProps) {
  const { stage } = p;
  switch (stage.kind) {
    case "warmup":
      return (
        <>
          {warmup[stage.index].options.map((option, i) => (
            <Button key={option} onClick={() => p.onWarmup(i)}>
              {option}
            </Button>
          ))}
          <Button variant="quiet" onClick={() => p.onWarmup(undefined)}>
            Skip these
          </Button>
        </>
      );
    case "intro":
      return (
        <>
          <Button variant="primary" onClick={() => p.onStart(stage.plan)}>
            Start
          </Button>
          <Button variant="quiet" onClick={() => p.onOtherFormat(stage.plan)}>
            A different way to learn
          </Button>
        </>
      );
    case "idea":
      return (
        <>
          <Button variant="primary" onClick={() => p.onTryOne(stage.run)}>
            Want to try one?
          </Button>
          <Button onClick={p.onReadIt}>Read it to me</Button>
          <div className="flex flex-wrap gap-x-8">
            {!stage.run.simpler && (
              <Button variant="quiet" onClick={() => p.onAnotherWay(stage.run)}>
                Another way
              </Button>
            )}
            <Button variant="quiet" onClick={() => p.onSkip(stage.run)}>
              Next idea
            </Button>
          </div>
        </>
      );
    case "check":
      return (
        <>
          {stage.run.lesson.ideas[stage.run.index].check.options.map((option, i) => (
            <Button key={option} onClick={() => p.onAnswer(stage.run, i)}>
              {option}
            </Button>
          ))}
          <Button variant="quiet" onClick={() => p.onSkip(stage.run)}>
            Skip this one
          </Button>
        </>
      );
    case "reply":
      return (
        <Button variant="primary" onClick={() => p.onNext(stage.run, stage.fits)}>
          {stage.run.index + 1 < stage.run.lesson.ideas.length ? "Next idea" : "Finish"}
        </Button>
      );
    case "end":
      return stage.door ? (
        <>
          <Button variant="primary" onClick={() => p.onNextLesson(stage.door!.topic.id)}>
            Yes, show me
          </Button>
          <Button variant="quiet" onClick={() => p.onNextLesson()}>
            Something else
          </Button>
        </>
      ) : (
        <Button variant="primary" onClick={() => p.onNextLesson()}>
          Another lesson
        </Button>
      );
    case "loading":
    case "allKnown":
      return null;
  }
}
