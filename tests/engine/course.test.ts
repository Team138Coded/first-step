import { describe, expect, it } from "vitest";
import {
  CHECKPOINT_ITEMS,
  MASTERY_FITS,
  canSkipAhead,
  courseAct,
  courseView,
  freshCourse,
  nextLesson,
  type CourseAction,
  type CourseState,
} from "@/lib/engine/course";
import { suggest } from "@/lib/engine/suggest";
import type { CourseLesson, Subject } from "@/lib/engine/types";

const said = (text: string) => ({ text, spoken: text });
/** A lesson whose Try questions all fit on option 0. */
const lesson = (id: string, needs: string[] = []): CourseLesson => ({
  id,
  title: id,
  skillId: id,
  status: "sample",
  needs,
  listen: said("listen"),
  tries: [0, 1, 2].map((n) => ({
    prompt: said(`${id} q${n}`),
    options: [said("fits"), said("other")],
    fits: [0],
    smaller: said("smaller"),
    example: said("example"),
  })),
  reflect: { prompt: said("reflect"), options: [said("a"), said("b")] },
});
const SUBJECT: Subject = {
  id: "s",
  name: "S",
  status: "sample",
  units: [
    { id: "u1", name: "U1", lessons: [lesson("a"), lesson("b")] },
    { id: "u2", name: "U2", lessons: [lesson("c"), lesson("d", ["a"])] },
    { id: "u3", name: "U3", lessons: [lesson("e"), lesson("f")] },
  ],
};

const act = (s: CourseState, ...actions: (CourseAction | "fit" | "miss" | "notSure")[]) =>
  actions.reduce<CourseState>((st, a) => {
    if (typeof a !== "string") return courseAct(st, a, SUBJECT);
    const v = courseView(st, SUBJECT);
    const item = v.kind === "try" || v.kind === "checkpoint" ? v.item : 0;
    return courseAct(st, { type: "answer", choice: a === "notSure" ? "notSure" : a === "fit" ? 0 : 1, item }, SUBJECT);
  }, s);
const begin = { type: "begin" } as const;
const listened = { type: "listened" } as const;
const reflected = { type: "reflected" } as const;
const fits = (n: number) => Array<"fit">(n).fill("fit");

/** A whole lesson with every answer fitting. */
const learnOne = (s: CourseState) => act(s, begin, listened, ...fits(MASTERY_FITS), reflected);
const start = freshCourse(SUBJECT, "starting");
const view = (s: CourseState) => courseView(s, SUBJECT);

describe("placement", () => {
  it("starts each level at its place in the subject", () => {
    expect(nextLesson(freshCourse(SUBJECT, "starting"), SUBJECT)?.id).toBe("a");
    expect(nextLesson(freshCourse(SUBJECT, "building"), SUBJECT)?.id).toBe("b");
    expect(nextLesson(freshCourse(SUBJECT, "confident"), SUBJECT)?.id).toBe("c");
    expect(nextLesson(freshCourse(SUBJECT, "ready"), SUBJECT)?.id).toBe("e");
  });

  it("stays inside a short subject", () => {
    const short: Subject = { ...SUBJECT, units: [SUBJECT.units[0]] };
    expect(nextLesson(freshCourse(short, "ready"), short)?.id).toBe("a");
    expect(nextLesson(freshCourse(short, "building"), short)?.id).toBe("b");
  });
});

describe("a lesson", () => {
  it("goes Listen, Try, Reflect, then a stop point naming next time", () => {
    expect(view(start)).toMatchObject({ kind: "start", lesson: { id: "a" } });
    let s = act(start, begin);
    expect(view(s)).toMatchObject({ kind: "listen", lesson: { id: "a" } });
    s = act(s, listened);
    expect(view(s)).toMatchObject({ kind: "try", way: "usual", item: 0, note: null });
    s = act(s, "fit");
    expect(view(s)).toMatchObject({ kind: "try", item: 1, note: "fits" });
    s = act(s, ...fits(MASTERY_FITS - 1));
    expect(view(s)).toMatchObject({ kind: "reflect" });
    s = act(s, reflected);
    expect(view(s)).toMatchObject({ kind: "stop", outcome: { kind: "learned", lessonId: "a" }, next: { id: "b" } });
    expect(view(act(s, begin))).toMatchObject({ kind: "listen", lesson: { id: "b" } });
  });

  it("needs most of the recent answers to fit, not every one", () => {
    const s = act(start, begin, listened, "fit", "miss", "fit", "fit");
    expect(view(s).kind).toBe("reflect");
  });

  it("answers a doubled tap once", () => {
    const s = act(start, begin, listened, "fit");
    expect(courseAct(s, { type: "answer", choice: 0, item: 0 }, SUBJECT)).toBe(s);
  });

  it("ignores actions that don't belong to the screen", () => {
    expect(act(start, listened)).toBe(start);
    expect(act(start, "fit")).toBe(start);
    expect(act(start, reflected)).toBe(start);
  });

  it("ends on 'finished' when every lesson is done", () => {
    let s = start;
    for (let i = 0; i < 6; i++) s = learnOne(s);
    expect(view(s)).toMatchObject({ kind: "stop", next: undefined });
    expect(view({ ...s, last: null })).toEqual({ kind: "finished" });
  });
});

describe("struggle", () => {
  it("switches way after two misses, and never uses a way a third time", () => {
    let s = act(start, begin, listened, "miss");
    expect(view(s)).toMatchObject({ way: "usual", note: "another" });
    s = act(s, "notSure");
    expect(view(s)).toMatchObject({ way: "smaller", note: "smaller" });
    s = act(s, "miss", "miss");
    expect(view(s)).toMatchObject({ way: "example", note: "example" });
  });

  it("steps back to the lesson before once every way has been tried, then returns", () => {
    let s = learnOne(start); // a is done
    s = act(s, begin, listened, "miss", "miss", "miss", "miss", "miss", "miss"); // b: every way
    expect(view(s)).toMatchObject({ kind: "stop", outcome: { kind: "steppedBack", lessonId: "b", to: "a" }, next: { id: "a" } });
    s = act(s, begin);
    expect(view(s)).toMatchObject({ kind: "listen", lesson: { id: "a" } });
    s = act(s, listened, ...fits(MASTERY_FITS), reflected);
    expect(view(s)).toMatchObject({ kind: "stop", next: { id: "b" } });
  });

  it("names the lesson a step back helps with on its first screen", () => {
    const s = act(learnOne(start), begin, listened, "miss", "miss", "miss", "miss", "miss", "miss");
    expect(view({ ...s, last: null })).toMatchObject({ kind: "start", lesson: { id: "a" }, stepBackFor: { id: "b" } });
  });

  it("steps back to the lesson a lesson needs, when it names one", () => {
    let s = freshCourse(SUBJECT, "confident"); // starts at c
    s = learnOne(s); // c
    s = act(s, begin, listened, "miss", "miss", "miss", "miss", "miss", "miss"); // d needs a
    expect(view(s)).toMatchObject({ outcome: { kind: "steppedBack", to: "a" } });
  });

  it("pauses gently when there is no easier lesson, and comes back to the same one", () => {
    const s = act(start, begin, listened, "miss", "miss", "miss", "miss", "miss", "miss");
    expect(view(s)).toMatchObject({ kind: "stop", outcome: { kind: "paused", lessonId: "a" }, next: { id: "a" } });
  });
});

describe("skipping ahead", () => {
  it("offers a checkpoint after two lessons learned with every answer fitting", () => {
    const one = learnOne(start);
    expect(canSkipAhead(one, SUBJECT)).toBe(false);
    const two = learnOne(one);
    expect(view(two)).toMatchObject({ kind: "stop", canSkipAhead: true, next: { id: "c" } });
  });

  it("doesn't offer it when an answer didn't fit", () => {
    const s = act(learnOne(start), begin, listened, "fit", "miss", "fit", "fit", reflected);
    expect(canSkipAhead(s, SUBJECT)).toBe(false);
  });

  it("skips the next lesson when every checkpoint answer fits", () => {
    let s = act(learnOne(learnOne(start)), { type: "checkpoint" });
    expect(view(s)).toMatchObject({ kind: "checkpoint", lesson: { id: "c" }, item: 0 });
    s = act(s, ...fits(CHECKPOINT_ITEMS));
    expect(view(s)).toMatchObject({ kind: "stop", outcome: { kind: "skipped", lessonId: "c" }, next: { id: "d" }, canSkipAhead: false });
  });

  it("just carries on to the lesson when a checkpoint answer doesn't fit", () => {
    const s = act(learnOne(learnOne(start)), { type: "checkpoint" }, "fit", "miss");
    expect(view(s)).toMatchObject({ kind: "stop", outcome: { kind: "checkpointStopped", lessonId: "c" }, next: { id: "c" } });
  });

  it("ignores a checkpoint that wasn't offered", () => {
    const one = learnOne(start);
    expect(act(one, { type: "checkpoint" })).toBe(one);
  });
});

describe("suggestions", () => {
  const p = (domain: string, level: "starting" | "building" | "confident" | "ready") => ({ domain, level, reason: "r" });

  it("suggests three, some footing first and already comfortable last, with a reason each", () => {
    const out = suggest([p("a", "ready"), p("b", "starting"), p("c", "building"), p("d", "confident"), p("e", "building")]);
    expect(out.map((x) => x.subjectId)).toEqual(["c", "e", "d"]);
    for (const x of out) expect(x.reason).toMatch(/^[A-Z].+\.$/);
  });

  it("keeps the domain order on a tie", () => {
    expect(suggest([p("a", "starting"), p("b", "starting")]).map((x) => x.subjectId)).toEqual(["a", "b"]);
  });
});
