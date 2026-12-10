"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { baselineBank, curriculumFor } from "@/data";
import { ROOMS } from "@/experience/scenes";
import { baselineProfile, baselineView } from "@/lib/engine/baseline";
import { courseView, lessonsOf, type CourseView, type Note, type Outcome } from "@/lib/engine/course";
import type { CourseLesson, Subject, TryItem } from "@/lib/engine/types";
import { useBaseline } from "@/lib/store/baseline";
import { hasWalk } from "@/lib/engine/walk";
import { useCourses } from "@/lib/store/courses";
import { optionPhrases } from "@/lib/voice/commands";
import { CARRY_ON, NOT_SURE, orList } from "@/lib/voice/phrases";
import { useScreenVoice, type VoiceAction } from "@/lib/voice/screen-voice";
import { useCanListen } from "@/lib/voice/use-voice";
import { Announcer } from "./announcer";
import { Button } from "./button";
import { Eyebrow, FocusHeading, SceneCard } from "./scene-card";
import { VoiceButton } from "./voice-button";
import { WelcomeWalk } from "./welcome-walk";
import { MOMENT_LINE, useBranchMoment } from "./chapter-on-open";

/** Kind words about the last answer, never "right" or "wrong". */
const NOTES: Record<Note, string> = {
  fits: "That fits.",
  another: "Let's try another one.",
  smaller: "Here's a smaller step to help.",
  example: "Here's an example to help.",
};

const SAMPLE_NOTE = "Sample lesson. It shows how lessons work and hasn't been checked by an educator yet.";

const itemOf = (lesson: CourseLesson, n: number): TryItem => lesson.tries[n % lesson.tries.length];

function unitOf(subject: Subject, lesson: CourseLesson) {
  return subject.units.find((u) => u.lessons.includes(lesson))?.name ?? "";
}

function titleOf(subject: Subject, id: string) {
  return lessonsOf(subject).find((l) => l.id === id)?.title ?? "";
}

/** The stop point's heading and line, by how the lesson ended. */
function stopWords(subject: Subject, outcome: Outcome): { heading: string; line: string } {
  const title = titleOf(subject, outcome.lessonId);
  switch (outcome.kind) {
    case "learned":
      return { heading: "That's a good place to stop", line: `You finished ${title}.` };
    case "skipped":
      return { heading: "You can skip ahead", line: `Those answers fitted, so ${title} is done.` };
    case "checkpointStopped":
      return { heading: "Let's take that lesson step by step", line: `${title} is next, one step at a time.` };
    case "steppedBack":
      return { heading: "Let's go back a step", line: `${titleOf(subject, outcome.to)} will help with ${title}.` };
    case "paused":
      return { heading: "Let's stop here for today", line: `You tried ${title} a few different ways today.` };
  }
}

/** Everything the screen says aloud, in the order it appears. */
function lineFor(subject: Subject, view: CourseView): string {
  switch (view.kind) {
    case "start":
      return `${view.lesson.title}. ${view.stepBackFor ? `This one comes first. It will help with ${view.stepBackFor.title}. ` : ""}Say begin when you're ready.`;
    case "listen":
      return `${view.lesson.listen.spoken} Say ready when you want to try, or again to hear it once more.`;
    case "try":
    case "checkpoint": {
      const item = itemOf(view.lesson, view.item);
      const note = view.kind === "try" && view.note ? `${NOTES[view.note]} ` : "";
      const help = view.kind === "try" && view.way !== "usual" ? `${(view.way === "smaller" ? item.smaller : item.example).spoken} ` : "";
      return `${note}${help}${item.prompt.spoken} You can say ${orList(item.options.map((o) => o.spoken))}. Or say not sure.`;
    }
    case "reflect":
      return `${view.lesson.reflect.prompt.spoken} You can say ${orList(view.lesson.reflect.options.map((o) => o.spoken))}.`;
    case "stop": {
      const { heading, line } = stopWords(subject, view.outcome);
      const next = view.next ? ` Next time: ${view.next.title}. Say start to begin it now.` : " That's the end of these sample lessons.";
      return `${heading}. ${line} Your place is saved.${next}${view.canSkipAhead ? " Or say quick check to skip ahead." : ""}`;
    }
    case "finished":
      return `That's every sample lesson in ${subject.name}. Say subjects to choose another.`;
  }
}

/**
 * A subject with a Welcome Walk takes it before its first lesson (Basic maths, Basic English);
 * the walk's result places the course. Every other subject goes straight to its lessons.
 */
export function CourseScreen({ subjectId }: { subjectId: string }) {
  const subject = curriculumFor(subjectId);
  const [courses, , act] = useCourses();
  const course = courses?.courses[subjectId];
  // After the walk, focus goes to the first lesson's heading, as on every new screen.
  const [placed, setPlaced] = useState(false);
  const walking = subject && course && hasWalk(subjectId) && !course.known && !course.run && !course.last && course.done.length === 0;
  // A new subject's branch is greeted when its lessons open (after any Welcome Walk).
  const branch = useBranchMoment(subjectId, !!subject && !!course && !walking);
  if (walking) return <WelcomeWalk subject={subject} onPlaced={(known) => (setPlaced(true), act(subjectId, { type: "placed", known }))} />;
  return (
    <>
      <Lessons subjectId={subjectId} focusFirst={placed} moment={branch.showing ? branch.actions : undefined} />
      {branch.moment}
    </>
  );
}

/**
 * Learning one subject, one thing at a time: a lesson's first screen, Listen, Try,
 * Reflect, then a stop point with "next time". What comes next is the engine's choice
 * (lib/engine/course.ts). Answers are never marked right or wrong, and nothing is
 * counted on screen. The lessons are SAMPLES, and say so.
 */
function Lessons({ subjectId, focusFirst, moment }: { subjectId: string; focusFirst: boolean; moment?: VoiceAction[] }) {
  const router = useRouter();
  const subject = curriculumFor(subjectId);
  const [baseline] = useBaseline();
  const [courses, choose, act] = useCourses();
  const canTalk = useCanListen();
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(focusFirst);

  const ready = baseline && baselineView(baseline, baselineBank).kind === "done";
  const course = courses?.courses[subjectId];
  const view = subject && course ? courseView(course, subject) : undefined;
  const viewKey = view ? `${view.kind}/${"lesson" in view ? view.lesson.id : ""}/${"item" in view ? view.item : ""}` : "";

  // Learn opens after the baseline. Coming straight here chooses the subject at the baseline's place.
  useEffect(() => {
    if (!baseline || !courses) return;
    if (!ready) return router.replace("/baseline");
    if (subject && !course) {
      const level = baselineProfile(baseline.answers, baselineBank).domains.find((d) => d.domain === subjectId)?.level ?? "starting";
      choose(subjectId, level);
    }
  }, [baseline, courses, ready, subject, course, subjectId, choose, router]);

  function run(action: Parameters<typeof act>[1]) {
    moved.current = true;
    act(subjectId, action);
  }
  const answer = (choice: number | "notSure") =>
    (view?.kind === "try" || view?.kind === "checkpoint") && run({ type: "answer", choice, item: view.item });

  let actions: VoiceAction[] = [];
  if (view?.kind === "start") actions = [{ say: ["begin", "start", "ready", "i'm ready"], run: () => run({ type: "begin" }) }];
  if (view?.kind === "listen") actions = [{ say: ["ready", "i'm ready", "try", "ready to try", "i'm ready to try", "next"], run: () => run({ type: "listened" }) }];
  if (view?.kind === "try" || view?.kind === "checkpoint") {
    const item = itemOf(view.lesson, view.item);
    actions = [...item.options.map((o, i) => ({ say: optionPhrases(o.spoken), run: () => answer(i) })), { say: NOT_SURE, run: () => answer("notSure") }];
  }
  if (view?.kind === "reflect") actions = view.lesson.reflect.options.map((o) => ({ say: optionPhrases(o.spoken), run: () => run({ type: "reflected" }) }));
  if (view?.kind === "stop") {
    actions = [
      ...(view.next ? [{ say: ["start", "begin", "next lesson", ...CARRY_ON], run: () => run({ type: "begin" }) }] : []),
      ...(view.canSkipAhead ? [{ say: ["quick check", "skip ahead", "check"], run: () => run({ type: "checkpoint" }) }] : []),
      { say: ["subjects", "choose another subject", "another subject"], run: () => router.push("/subjects") },
    ];
  }
  if (view?.kind === "finished") actions = [{ say: ["subjects", "choose another subject", ...CARRY_ON], run: () => router.push("/subjects") }];

  const line = subject && view ? lineFor(subject, view) : "";
  // While a story moment is open, the voice only hears "skip" and its friends.
  const voice = useScreenVoice({ line: moment ? MOMENT_LINE : line, actions: moment ?? actions, help: "Say again to hear it once more." });

  // Each new screen: focus its heading so a screen reader reads it, and say it aloud when read-aloud is on.
  const say = voice.say;
  useEffect(() => {
    if (!viewKey) return;
    if (moved.current) heading.current?.focus();
    say(line);
    // The line belongs to the view; speak once per new view, not on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewKey, say]);

  if (!subject) {
    return (
      <SceneCard scene="hallway">
        <FocusHeading refTo={heading}>These lessons aren&apos;t written yet</FocusHeading>
        <div className="mt-8">
          <Button variant="primary" onClick={() => router.push("/subjects")}>
            Choose a subject
          </Button>
        </div>
      </SceneCard>
    );
  }
  if (!view) return null;

  const talk = canTalk && <VoiceButton listening={voice.listening} onClick={voice.toggle} />;
  const again = (
    <Button variant="quiet" onClick={() => voice.tell(line, true)}>
      Say it again
    </Button>
  );

  return (
    <>
      <SceneCard scene={ROOMS[subjectId] ?? "hallway"}>
        {view.kind === "start" && (
          <>
            <Eyebrow>
              {subject.name}: {unitOf(subject, view.lesson)}
            </Eyebrow>
            <FocusHeading refTo={heading}>{view.lesson.title}</FocusHeading>
            {view.stepBackFor && <p className="mt-4">This one comes first. It will help with {view.stepBackFor.title}.</p>}
            <p className="mt-4 text-small text-ink-soft">{SAMPLE_NOTE}</p>
            <Actions talk={talk}>
              <Button variant="primary" onClick={() => run({ type: "begin" })}>
                Begin
              </Button>
            </Actions>
          </>
        )}

        {view.kind === "listen" && (
          <>
            <Eyebrow>Listen or read</Eyebrow>
            <FocusHeading refTo={heading}>{view.lesson.title}</FocusHeading>
            <p className="mt-4">{view.lesson.listen.text}</p>
            <Actions talk={talk}>
              <Button variant="primary" onClick={() => run({ type: "listened" })}>
                I&apos;m ready to try
              </Button>
              {again}
            </Actions>
          </>
        )}

        {(view.kind === "try" || view.kind === "checkpoint") && (
          <TryCard view={view} headingRef={heading} onAnswer={answer} again={again} talk={talk} />
        )}

        {view.kind === "reflect" && (
          <>
            <Eyebrow>Think about it</Eyebrow>
            <FocusHeading refTo={heading}>{view.lesson.reflect.prompt.text}</FocusHeading>
            <p className="mt-4">Any answer is fine.</p>
            <div role="group" aria-label="Answers" className="mt-8 grid gap-3 sm:max-w-md">
              {view.lesson.reflect.options.map((o) => (
                <Button key={o.text} onClick={() => run({ type: "reflected" })} className="justify-start text-left">
                  {o.text}
                </Button>
              ))}
            </div>
            <Actions talk={talk}>{again}</Actions>
          </>
        )}

        {view.kind === "stop" && <StopCard subject={subject} view={view} headingRef={heading} run={run} talk={talk} onSubjects={() => router.push("/subjects")} />}

        {view.kind === "finished" && (
          <>
            <FocusHeading refTo={heading}>That&apos;s every sample lesson in {subject.name}</FocusHeading>
            <Actions talk={talk}>
              <Button variant="primary" onClick={() => router.push("/subjects")}>
                Choose another subject
              </Button>
            </Actions>
          </>
        )}
      </SceneCard>
      <Announcer text={voice.spoken} />
    </>
  );
}

function Actions({ talk, children }: { talk: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
      {children}
      {talk}
    </div>
  );
}

function TryCard({
  view,
  headingRef,
  onAnswer,
  again,
  talk,
}: {
  view: Extract<CourseView, { kind: "try" | "checkpoint" }>;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  onAnswer: (choice: number | "notSure") => void;
  again: React.ReactNode;
  talk: React.ReactNode;
}) {
  const item = itemOf(view.lesson, view.item);
  const note = view.kind === "try" ? view.note : null;
  const way = view.kind === "try" ? view.way : "usual";
  return (
    <>
      <Eyebrow>{view.kind === "checkpoint" ? "Quick check" : "Try"}</Eyebrow>
      {note && <p className="mb-4 font-bold">{NOTES[note]}</p>}
      <FocusHeading refTo={headingRef}>{item.prompt.text}</FocusHeading>
      {/* After the question in reading order, so the heading is read first and the help straight after. */}
      {way !== "usual" && (
        <p className="mt-4 rounded-lg border-2 border-ink/30 px-4 py-3">{way === "smaller" ? item.smaller.text : item.example.text}</p>
      )}
      <div role="group" aria-label="Answers" className="mt-8 grid gap-3 sm:max-w-md">
        {item.options.map((o, i) => (
          <Button key={o.text} onClick={() => onAnswer(i)} className="justify-start text-left">
            {o.text}
          </Button>
        ))}
      </div>
      <Actions talk={talk}>
        <Button variant="quiet" onClick={() => onAnswer("notSure")}>
          I&apos;m not sure
        </Button>
        {again}
      </Actions>
    </>
  );
}

function StopCard({
  subject,
  view,
  headingRef,
  run,
  talk,
  onSubjects,
}: {
  subject: Subject;
  view: Extract<CourseView, { kind: "stop" }>;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  run: (action: { type: "begin" } | { type: "checkpoint" }) => void;
  talk: React.ReactNode;
  onSubjects: () => void;
}) {
  const { heading, line } = stopWords(subject, view.outcome);
  return (
    <>
      <FocusHeading refTo={headingRef}>{heading}</FocusHeading>
      <p className="mt-4">{line}</p>
      <p className="mt-4">Your place is saved.</p>
      <p className="mt-4 font-bold">{view.next ? `Next time: ${view.next.title}.` : "That's the end of these sample lessons."}</p>
      <Actions talk={talk}>
        {view.next ? (
          <Button variant="primary" onClick={() => run({ type: "begin" })}>
            Start: {view.next.title}
          </Button>
        ) : (
          <Button variant="primary" onClick={onSubjects}>
            Choose another subject
          </Button>
        )}
        {view.canSkipAhead && <Button onClick={() => run({ type: "checkpoint" })}>Skip ahead with a quick check</Button>}
      </Actions>
    </>
  );
}
