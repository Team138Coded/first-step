import { CONFIG } from "@/core/config.ts";
import { diagnosticDone, freshKnowledge, fringe, infer, nextConcept, type KnowledgeState } from "@/core/learning.ts";
import { graphOf, lessonsOf } from "./course";
import type { CourseLesson, Subject, TryItem } from "./types";

export { conceptsOf } from "./course";

/*
 * Wren's Welcome Walk: the no-marks baseline for one course (ALGORITHMS.md 7, PRODUCT.md).
 *
 * - Each lesson is a concept. The walk asks about the concept that settles the most either
 *   way (nextConcept), using that lesson's own Try questions as its items.
 * - Two answers that agree settle a concept (infer). Both fit: it and what it builds on are
 *   known. Both don't: it and what builds on it are not known yet. Split: a third item.
 *   "I'm not sure" counts as not fitting, and is never a wrong answer.
 * - At most CONFIG.learning.budget questions, with a rest after every CONFIG.learning.chunk.
 *   The learner can ask for a rest at any time, and leave: the state is saved.
 * - The result is words only: known, next (the outer fringe), or later.
 */

/** Subjects with a Welcome Walk. Everyday routines keeps its placement from the first baseline. */
const WALKS = new Set(["numbers", "reading"]);
export const hasWalk = (subjectId: string) => WALKS.has(subjectId);

export type WalkState = {
  version: 1;
  started: boolean;
  knowledge: KnowledgeState;
  answers: Record<string, boolean[]>; // per concept, in the order asked
  current: string | null; // a concept with a split answer, asked again next
  asked: number; // questions asked in the whole walk
  sinceRest: number;
  resting: boolean;
  finished: boolean; // the learner chose to skip the walk
};

export const freshWalk = (subject: Subject): WalkState => ({
  version: 1,
  started: false,
  knowledge: freshKnowledge(graphOf(subject)),
  answers: {},
  current: null,
  asked: 0,
  sinceRest: 0,
  resting: false,
  finished: false,
});

export type WalkView =
  | { kind: "intro" }
  | { kind: "ask"; lesson: CourseLesson; item: number; question: TryItem }
  | { kind: "rest" }
  | { kind: "done" };

export function walkView(s: WalkState, subject: Subject): WalkView {
  if (!s.started) return { kind: "intro" };
  if (s.finished || diagnosticDone(s.knowledge, s.asked)) return { kind: "done" };
  if (s.resting) return { kind: "rest" };
  const id = s.current ?? nextConcept(graphOf(subject), s.knowledge);
  const lesson = lessonsOf(subject).find((l) => l.id === id);
  const item = id ? (s.answers[id]?.length ?? 0) : 0;
  // infer settles a concept by its third answer and every lesson has at least three tries.
  if (!lesson || item >= lesson.tries.length) return { kind: "done" };
  return { kind: "ask", lesson, item, question: lesson.tries[item] };
}

export type WalkAction =
  | { type: "start" }
  | { type: "answer"; item: number; choice: number | "notSure" } // item: the walk's question count, so a late tap answers nothing
  | { type: "rest" } // "I need a break"
  | { type: "carryOn" }
  | { type: "skip" }; // start at the beginning instead

export function walkAct(s: WalkState, action: WalkAction, subject: Subject): WalkState {
  const view = walkView(s, subject);
  switch (action.type) {
    case "start":
      return view.kind === "intro" ? { ...s, started: true } : s;
    case "skip":
      return view.kind === "done" ? s : { ...s, started: true, finished: true };
    case "rest":
      return view.kind === "ask" ? { ...s, resting: true } : s;
    case "carryOn":
      return view.kind === "rest" ? { ...s, resting: false, sinceRest: 0 } : s;
    case "answer": {
      if (view.kind !== "ask" || action.item !== s.asked) return s;
      const id = view.lesson.id;
      const answers = [...(s.answers[id] ?? []), action.choice !== "notSure" && view.question.fits.includes(action.choice)];
      const settled = infer(graphOf(subject), s.knowledge, id, answers);
      const sinceRest = s.sinceRest + 1;
      return {
        ...s,
        answers: { ...s.answers, [id]: answers },
        knowledge: settled === "ask" ? s.knowledge : settled,
        current: settled === "ask" ? id : null,
        asked: s.asked + 1,
        sinceRest,
        resting: sinceRest >= CONFIG.learning.chunk,
      };
    }
  }
}

export const KNOWN = "You already know this.";
export const NEXT = "Let's learn this next.";
export const LATER = "Coming later.";

/** The walk's result for every lesson, in plain words only. Unsettled counts as not known yet. */
export function walkResults(s: WalkState, subject: Subject): { lessonId: string; title: string; words: string }[] {
  const next = new Set(fringe(graphOf(subject), s.knowledge));
  return lessonsOf(subject).map((l) => ({
    lessonId: l.id,
    title: l.title,
    words: s.knowledge[l.id] === "known" ? KNOWN : next.has(l.id) ? NEXT : LATER,
  }));
}

/** The lessons the walk found known, to place the course. */
export const walkKnown = (s: WalkState): string[] => Object.keys(s.knowledge).filter((id) => s.knowledge[id] === "known");
