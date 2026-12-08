import { describe, expect, it } from "vitest";
import { CONFIG } from "@/core/config.ts";
import { curriculumFor } from "@/data";
import { courseAct, courseView, freshCourse, lessonsOf, nextLesson } from "@/lib/engine/course";
import { conceptsOf, freshWalk, hasWalk, walkAct, walkResults, walkView, type WalkState } from "@/lib/engine/walk";

const maths = curriculumFor("numbers")!;
const lessons = lessonsOf(maths);
const fitsFor = (lessonId: string, item: number) => lessons.find((l) => l.id === lessonId)!.tries[item].fits[0];
const notFit = (lessonId: string, item: number) => (fitsFor(lessonId, item) === 0 ? 1 : 0);

/** Walk to the end, answering by a rule (true = an answer that fits), taking every rest. */
function walk(rule: (lessonId: string, nth: number) => boolean, s: WalkState = freshWalk(maths)) {
  const asked: string[] = [];
  for (let guard = 0; guard < 100; guard++) {
    const v = walkView(s, maths);
    if (v.kind === "done") break;
    if (v.kind === "rest") {
      s = walkAct(s, { type: "carryOn" }, maths);
      continue;
    }
    if (v.kind === "intro") {
      s = walkAct(s, { type: "start" }, maths);
      continue;
    }
    asked.push(v.lesson.id);
    const fits = rule(v.lesson.id, v.item);
    s = walkAct(s, { type: "answer", item: s.asked, choice: fits ? fitsFor(v.lesson.id, v.item) : notFit(v.lesson.id, v.item) }, maths);
  }
  return { s, asked };
}

describe("Wren's Welcome Walk: the concept graph", () => {
  it("only Basic maths and Basic English have a walk; routines keeps its baseline placement", () => {
    expect(hasWalk("numbers")).toBe(true);
    expect(hasWalk("reading")).toBe(true);
    expect(hasWalk("routines")).toBe(false);
  });
  it("each lesson is a concept, its needs are its prerequisites, and teaching order is its difficulty", () => {
    const cs = conceptsOf(maths);
    expect(cs.map((c) => c.id)).toEqual(lessons.map((l) => l.id));
    expect(cs[5].needs).toEqual(["numbers-2-count-to-ten", "numbers-4-add-within-five"]);
    expect(cs.map((c) => c.difficulty)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });
});

describe("Wren's Welcome Walk: inference along the graph", () => {
  it("opens with a plain intro, then asks", () => {
    const s = freshWalk(maths);
    expect(walkView(s, maths).kind).toBe("intro");
    expect(walkView(walkAct(s, { type: "start" }, maths), maths).kind).toBe("ask");
  });
  it("two answers that fit mark the concept and everything it builds on as known", () => {
    let s = walkAct(freshWalk(maths), { type: "start" }, maths);
    const v = walkView(s, maths);
    if (v.kind !== "ask") throw new Error("expected a question");
    const id = v.lesson.id;
    s = walkAct(s, { type: "answer", item: 0, choice: fitsFor(id, 0) }, maths);
    s = walkAct(s, { type: "answer", item: 1, choice: fitsFor(id, 1) }, maths);
    expect(s.knowledge[id]).toBe("known");
    for (const need of lessons.find((l) => l.id === id)!.needs) expect(s.knowledge[need]).toBe("known");
  });
  it("two that don't fit mark the concept and what builds on it as not known yet", () => {
    let s = walkAct(freshWalk(maths), { type: "start" }, maths);
    const v = walkView(s, maths);
    if (v.kind !== "ask") throw new Error("expected a question");
    const id = v.lesson.id;
    s = walkAct(s, { type: "answer", item: 0, choice: "notSure" }, maths);
    s = walkAct(s, { type: "answer", item: 1, choice: notFit(id, 1) }, maths);
    expect(s.knowledge[id]).toBe("unknown");
    const after = lessons.filter((l) => l.needs.includes(id));
    for (const l of after) expect(s.knowledge[l.id]).toBe("unknown");
  });
  it("one slip is not enough: split answers ask a third item about the same concept", () => {
    let s = walkAct(freshWalk(maths), { type: "start" }, maths);
    const v = walkView(s, maths);
    if (v.kind !== "ask") throw new Error("expected a question");
    s = walkAct(s, { type: "answer", item: 0, choice: fitsFor(v.lesson.id, 0) }, maths);
    s = walkAct(s, { type: "answer", item: 1, choice: notFit(v.lesson.id, 1) }, maths);
    const third = walkView(s, maths);
    expect(third.kind === "ask" && third.lesson.id === v.lesson.id && third.item === 2).toBe(true);
  });
  it("a late or doubled tap answers nothing", () => {
    const s = walkAct(freshWalk(maths), { type: "start" }, maths);
    expect(walkAct(s, { type: "answer", item: 5, choice: 0 }, maths)).toBe(s);
  });
});

describe("Wren's Welcome Walk: short, chunked, ends in plain words", () => {
  it("someone who knows it all is done quickly, and every concept says 'You already know this.'", () => {
    const { s, asked } = walk(() => true);
    expect(asked.length).toBeLessThan(lessons.length * 2);
    expect(walkResults(s, maths).every((r) => r.words === "You already know this.")).toBe(true);
  });
  it("someone just starting: the first concept is next, the rest come later, nothing is known", () => {
    const { s } = walk(() => false);
    const results = walkResults(s, maths);
    expect(results.find((r) => r.lessonId === "numbers-1-count-to-five")!.words).toBe("Let's learn this next.");
    expect(results.filter((r) => r.words === "You already know this.")).toHaveLength(0);
    expect(results.filter((r) => r.words === "Let's learn this next.")).toHaveLength(1);
  });
  it("knows counting but not money: counting is known, money is next or later", () => {
    const { s } = walk((id) => !/coins|change/.test(id));
    const words = Object.fromEntries(walkResults(s, maths).map((r) => [r.lessonId, r.words]));
    expect(words["numbers-2-count-to-ten"]).toBe("You already know this.");
    expect(words["numbers-7-counting-coins"]).toBe("Let's learn this next.");
    expect(words["numbers-8-paying-and-change"]).toBe("Coming later.");
  });
  it(`rests after every ${CONFIG.learning.chunk} questions and never asks more than ${CONFIG.learning.budget}`, () => {
    let s = walkAct(freshWalk(maths), { type: "start" }, maths);
    let n = 0;
    let rests = 0;
    for (let guard = 0; guard < 100; guard++) {
      const v = walkView(s, maths);
      if (v.kind === "done") break;
      if (v.kind === "rest") {
        expect(n % CONFIG.learning.chunk).toBe(0);
        rests++;
        s = walkAct(s, { type: "carryOn" }, maths);
        continue;
      }
      if (v.kind !== "ask") throw new Error(v.kind);
      // Alternate so concepts need third items and the walk runs long.
      s = walkAct(s, { type: "answer", item: s.asked, choice: n % 2 ? fitsFor(v.lesson.id, v.item) : notFit(v.lesson.id, v.item) }, maths);
      n++;
    }
    expect(n).toBeLessThanOrEqual(CONFIG.learning.budget);
    expect(rests).toBeGreaterThan(0);
  });
  it("results are words only: no numbers, scores or 'wrong'", () => {
    for (const rule of [() => true, () => false, (id: string) => id < "numbers-5"]) {
      const text = walkResults(walk(rule).s, maths).map((r) => r.words).join(" ");
      expect(text).not.toMatch(/\d|score|wrong|mark|%/i);
    }
  });
});

describe("the course after the walk follows the personalised path", () => {
  it("known lessons are never offered; the first lesson is ready (its needs are known)", () => {
    const { s } = walk((id) => !/coins|change/.test(id));
    let c = freshCourse(maths, "starting");
    c = courseAct(c, { type: "placed", known: walkResults(s, maths).filter((r) => r.words === "You already know this.").map((r) => r.lessonId) }, maths);
    expect(nextLesson(c, maths)!.id).toBe("numbers-7-counting-coins");
    expect(courseView(c, maths).kind).toBe("start");
  });
  it("as lessons are learned, the path opens the deeper ones in prerequisite order, easiest first", () => {
    let c = courseAct(freshCourse(maths, "starting"), { type: "placed", known: [] }, maths);
    const order: string[] = [];
    for (let guard = 0; guard < 20 && nextLesson(c, maths); guard++) {
      const l = nextLesson(c, maths)!;
      order.push(l.id);
      for (const need of l.needs) expect(order).toContain(need);
      c = { ...c, done: [...c.done, { lessonId: l.id, how: "learned", firstTry: false }] };
    }
    expect(order).toEqual(lessons.map((l) => l.id));
  });
  it("placing only works before a lesson has started", () => {
    let c = courseAct(freshCourse(maths, "starting"), { type: "begin" }, maths);
    expect(courseAct(c, { type: "placed", known: [] }, maths)).toBe(c);
    c = freshCourse(maths, "starting");
    expect(courseAct(c, { type: "placed", known: ["not-a-lesson"] }, maths).known).toEqual([]);
  });
});
