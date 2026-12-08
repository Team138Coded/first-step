import { conceptGraph, learningPath, type Concept, type ConceptGraph, type KnowledgeState } from "@/core/learning.ts";
import type { DomainLevel } from "./baseline";
import type { CourseLesson, Subject } from "./types";

/*
 * Learning one subject, as pure functions over a small saved state.
 *
 * - A lesson is Listen, then Try, then Reflect, one thing at a time.
 * - Mastery: Try ends once MASTERY_FITS of the last MASTERY_WINDOW answers fitted.
 *   The lesson is then secure, and the next one opens. Time plays no part.
 * - Struggle: two answers that don't fit in one way of asking switch to the next way
 *   (a smaller step first, then an example first). No way is used a third time. When
 *   every way has been tried, the learner steps back to the lesson before.
 * - Easy: two lessons in a row learned with every answer fitting offer a short
 *   checkpoint. If it all fits, the next lesson is skipped.
 * - Every lesson ends on a stop point with a one-line "next time".
 *
 * Every threshold is a named constant, a placeholder until the real numbers are chosen
 * (open question Q6). Nothing here is ever shown as a number.
 */

export const MASTERY_FITS = 3;
export const MASTERY_WINDOW = 4;
export const MISSES_TO_SWITCH = 2;
export const FIRST_TRY_LESSONS_TO_SKIP = 2;
export const CHECKPOINT_ITEMS = 2;

/** The ways a Try question can be asked, in the order they are offered. */
export const WAYS = ["usual", "smaller", "example"] as const;
export type Way = (typeof WAYS)[number];

/** Where a level from the baseline starts in a subject: which unit, and which lesson in it. */
export const PLACEMENT: Record<DomainLevel, { unit: number; lesson: number }> = {
  starting: { unit: 0, lesson: 0 },
  building: { unit: 0, lesson: 1 },
  confident: { unit: 1, lesson: 0 },
  ready: { unit: 2, lesson: 0 },
};

export type Attempt = { fits: boolean; way: Way };

/** What the learner is doing in a lesson right now. */
export type Run =
  | { lessonId: string; phase: "listen" }
  | { lessonId: string; phase: "try"; way: Way; item: number; attempts: Attempt[]; note: Note | null }
  | { lessonId: string; phase: "reflect"; firstTry: boolean }
  | { lessonId: string; phase: "checkpoint"; item: number };

/** A short, kind line about the last answer, shown with the next question. */
export type Note = "fits" | "another" | "smaller" | "example";

/** How the last lesson ended: the stop point. */
export type Outcome =
  | { kind: "learned"; lessonId: string }
  | { kind: "skipped"; lessonId: string } // a checkpoint fitted
  | { kind: "checkpointStopped"; lessonId: string } // not every checkpoint answer fitted: that's fine
  | { kind: "steppedBack"; lessonId: string; to: string }
  | { kind: "paused"; lessonId: string }; // every way tried and no lesson before it

export type Done = { lessonId: string; how: "learned" | "skipped"; firstTry: boolean };

export type CourseState = {
  version: 1;
  from: number; // the placement: lessons before this index were placed past by the baseline
  known?: string[]; // set by Wren's Welcome Walk: lessons already known. Then the order is the personalised path.
  done: Done[]; // in the order they were done
  stepBack: { lessonId: string; for: string } | null; // an easier lesson to take before going on, and the one it helps with
  run: Run | null;
  last: Outcome | null;
};

export function freshCourse(subject: Subject, level: DomainLevel): CourseState {
  const { unit, lesson } = PLACEMENT[level];
  const units = subject.units.slice(0, Math.min(unit, Math.max(0, subject.units.length - 1)));
  const at = units.reduce((n, u) => n + u.lessons.length, 0);
  const inUnit = subject.units[units.length]?.lessons.length ?? 0;
  return { version: 1, from: at + Math.min(lesson, Math.max(0, inUnit - 1)), done: [], stepBack: null, run: null, last: null };
}

export const lessonsOf = (subject: Subject): CourseLesson[] => subject.units.flatMap((u) => u.lessons);
const lessonById = (subject: Subject, id: string) => lessonsOf(subject).find((l) => l.id === id);
const isDone = (s: CourseState, id: string) => s.done.some((d) => d.lessonId === id);

/** A subject as a concept graph (ALGORITHMS.md 7): each lesson is a concept, its needs are its prerequisites, its place is its difficulty. */
export const conceptsOf = (subject: Subject): Concept[] => lessonsOf(subject).map((l, i) => ({ id: l.id, needs: l.needs, difficulty: i + 1 }));

const graphs = new WeakMap<Subject, ConceptGraph>();
/** Built once per subject: O(V (V + E)). */
export function graphOf(subject: Subject): ConceptGraph {
  let g = graphs.get(subject);
  if (!g) graphs.set(subject, (g = conceptGraph(conceptsOf(subject))));
  return g;
}

/** The personalised path: every lesson not known yet, prerequisites first, easiest first among the ready ones. */
export function pathOf(subject: Subject, known: readonly string[]): CourseLesson[] {
  const g = graphOf(subject);
  const k: KnowledgeState = Object.fromEntries(g.concepts.map((c) => [c.id, known.includes(c.id) ? "known" : "unknown"]));
  return learningPath(g, k).map((id) => lessonById(subject, id)!);
}
const pathNow = (s: CourseState, subject: Subject, known: string[]) => pathOf(subject, [...known, ...s.done.map((d) => d.lessonId)]);

/** The lesson to take next, or undefined when every lesson from the placement on is done. */
export function nextLesson(s: CourseState, subject: Subject): CourseLesson | undefined {
  if (s.stepBack) return lessonById(subject, s.stepBack.lessonId);
  if (s.known) return pathNow(s, subject, s.known)[0];
  return lessonsOf(subject).find((l, i) => i >= s.from && !isDone(s, l.id));
}

/** The lesson after `lesson` that isn't done, for "next time". */
function lessonAfter(s: CourseState, subject: Subject, lesson: CourseLesson): CourseLesson | undefined {
  const all = s.known ? pathNow(s, subject, s.known) : lessonsOf(subject);
  return all.slice(all.findIndex((l) => l.id === lesson.id) + 1).find((l) => !isDone(s, l.id));
}

/** The easier lesson to step back to: the one it needs, or else the one before it. */
function lessonBefore(subject: Subject, lesson: CourseLesson): CourseLesson | undefined {
  const all = lessonsOf(subject);
  return (lesson.needs.length ? lessonById(subject, lesson.needs[0]) : undefined) ?? all[all.indexOf(lesson) - 1];
}

/** A checkpoint is offered after two lessons in a row learned with every answer fitting, if there is one to skip. */
export function canSkipAhead(s: CourseState, subject: Subject): boolean {
  if (s.run || s.last?.kind !== "learned") return false;
  const recent = s.done.slice(-FIRST_TRY_LESSONS_TO_SKIP);
  if (recent.length < FIRST_TRY_LESSONS_TO_SKIP || !recent.every((d) => d.how === "learned" && d.firstTry)) return false;
  const next = nextLesson(s, subject);
  return next !== undefined && lessonAfter(s, subject, next) !== undefined;
}

export type CourseView =
  | { kind: "start"; lesson: CourseLesson; stepBackFor?: CourseLesson } // the lesson's first screen
  | { kind: "listen"; lesson: CourseLesson }
  | { kind: "try"; lesson: CourseLesson; way: Way; item: number; note: Note | null }
  | { kind: "checkpoint"; lesson: CourseLesson; item: number }
  | { kind: "reflect"; lesson: CourseLesson }
  | { kind: "stop"; outcome: Outcome; next?: CourseLesson; canSkipAhead: boolean } // the stop point
  | { kind: "finished" }; // every lesson in the subject is done

/** Exactly one thing to show. */
export function courseView(s: CourseState, subject: Subject): CourseView {
  const run = s.run;
  const lesson = run && lessonById(subject, run.lessonId);
  if (run && lesson) {
    if (run.phase === "listen") return { kind: "listen", lesson };
    if (run.phase === "try") return { kind: "try", lesson, way: run.way, item: run.item, note: run.note };
    if (run.phase === "checkpoint") return { kind: "checkpoint", lesson, item: run.item };
    return { kind: "reflect", lesson };
  }
  const next = nextLesson(s, subject);
  if (s.last) return { kind: "stop", outcome: s.last, next, canSkipAhead: canSkipAhead(s, subject) };
  if (!next) return { kind: "finished" };
  const stepBackFor = s.stepBack ? lessonById(subject, s.stepBack.for) : undefined;
  return { kind: "start", lesson: next, stepBackFor };
}

export type CourseAction =
  | { type: "begin" } // start the next lesson, from its first screen or the stop point
  | { type: "listened" } // Listen is done: on to Try
  | { type: "answer"; choice: number | "notSure"; item: number } // a Try or checkpoint answer, to the question on screen
  | { type: "reflected" } // any reflection ends the lesson
  | { type: "checkpoint" } // take the offered checkpoint
  | { type: "placed"; known: string[] }; // the Welcome Walk's result, before any lesson has started

const fitsAt = (lesson: CourseLesson, item: number, choice: number | "notSure") =>
  choice !== "notSure" && lesson.tries[item % lesson.tries.length].fits.includes(choice);

export function courseAct(s: CourseState, action: CourseAction, subject: Subject): CourseState {
  const view = courseView(s, subject);
  switch (action.type) {
    case "placed": {
      if (s.run || s.last || s.done.length || s.known) return s;
      const ids = new Set(lessonsOf(subject).map((l) => l.id));
      return { ...s, from: 0, known: action.known.filter((id) => ids.has(id)) };
    }
    case "begin": {
      if (view.kind !== "start" && !(view.kind === "stop" && view.next)) return s;
      const lesson = view.kind === "start" ? view.lesson : view.next!;
      return { ...s, last: null, run: { lessonId: lesson.id, phase: "listen" } };
    }
    case "listened":
      if (view.kind !== "listen") return s;
      return { ...s, run: { lessonId: view.lesson.id, phase: "try", way: "usual", item: 0, attempts: [], note: null } };
    case "checkpoint": {
      if (view.kind !== "stop" || !view.canSkipAhead || !view.next) return s;
      return { ...s, last: null, run: { lessonId: view.next.id, phase: "checkpoint", item: 0 } };
    }
    case "reflected": {
      if (view.kind !== "reflect" || s.run?.phase !== "reflect") return s;
      const lesson = view.lesson;
      return {
        ...s,
        done: [...s.done, { lessonId: lesson.id, how: "learned", firstTry: s.run.firstTry }],
        stepBack: s.stepBack?.lessonId === lesson.id ? null : s.stepBack,
        run: null,
        last: { kind: "learned", lessonId: lesson.id },
      };
    }
    case "answer": {
      // A late or doubled tap answers the question it was for, or nothing.
      if ((view.kind === "try" || view.kind === "checkpoint") && view.item !== action.item) return s;
      if (view.kind === "checkpoint") {
        const { lesson, item } = view;
        if (!fitsAt(lesson, item, action.choice)) return { ...s, run: null, last: { kind: "checkpointStopped", lessonId: lesson.id } };
        if (item + 1 < Math.min(CHECKPOINT_ITEMS, lesson.tries.length)) return { ...s, run: { lessonId: lesson.id, phase: "checkpoint", item: item + 1 } };
        return {
          ...s,
          done: [...s.done, { lessonId: lesson.id, how: "skipped", firstTry: true }],
          run: null,
          last: { kind: "skipped", lessonId: lesson.id },
        };
      }
      if (view.kind !== "try" || s.run?.phase !== "try") return s;
      return tryAnswer(s, s.run, view.lesson, action.choice, subject);
    }
  }
}

function tryAnswer(
  s: CourseState,
  run: Extract<Run, { phase: "try" }>,
  lesson: CourseLesson,
  choice: number | "notSure",
  subject: Subject,
): CourseState {
  const fits = fitsAt(lesson, run.item, choice);
  const attempts = [...run.attempts, { fits, way: run.way }];

  // Mastery: enough of the recent answers fitted.
  if (attempts.slice(-MASTERY_WINDOW).filter((a) => a.fits).length >= MASTERY_FITS) {
    return { ...s, run: { lessonId: lesson.id, phase: "reflect", firstTry: attempts.every((a) => a.fits) } };
  }
  const item = run.item + 1;
  if (fits) return { ...s, run: { ...run, item, attempts, note: "fits" } };

  // Not yet: keep this way until it has missed twice, then the next way, never a third time.
  const misses = attempts.filter((a) => !a.fits && a.way === run.way).length;
  if (misses < MISSES_TO_SWITCH) return { ...s, run: { ...run, item, attempts, note: "another" } };
  const way = WAYS[WAYS.indexOf(run.way) + 1] as Exclude<Way, "usual"> | undefined;
  if (way) return { ...s, run: { ...run, way, item, attempts, note: way } };

  // Every way has been tried: an easier lesson first, or a pause if there isn't one.
  const before = lessonBefore(subject, lesson);
  if (!before) return { ...s, run: null, last: { kind: "paused", lessonId: lesson.id } };
  const helps = s.stepBack?.for ?? lesson.id; // stepping back again still leads to the same lesson
  return { ...s, run: null, stepBack: { lessonId: before.id, for: helps }, last: { kind: "steppedBack", lessonId: lesson.id, to: before.id } };
}
