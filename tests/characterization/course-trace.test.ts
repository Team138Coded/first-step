import { expect, it } from "vitest";
import { courseAct, courseView, freshCourse, type CourseAction, type CourseState } from "@/lib/engine/course";
import { routines } from "./fixtures";

type Policy = { missLesson2: boolean; checkpoint: "ignore" | "take" | "miss" };

// Every answer fits, except (if missLesson2) the 2nd lesson's first two answers, which miss.
// checkpoint: "take" takes an offered checkpoint and fits it; "miss" takes it and says "not sure".
function run(p: Policy) {
  let s: CourseState = freshCourse(routines, "building");
  const lessonsSeen: string[] = [];
  let misses = 0;
  const trace: { action: CourseAction; view: ReturnType<typeof courseView> }[] = [];

  for (let n = 0; n < 200; n++) {
    const v = courseView(s, routines);
    // The last lesson ends on its stop point with no next lesson; that is the end of the run.
    if (v.kind === "finished" || (v.kind === "stop" && !v.next)) return { trace, end: v };
    if ("lesson" in v && lessonsSeen.at(-1) !== v.lesson.id) lessonsSeen.push(v.lesson.id);
    let action: CourseAction;
    switch (v.kind) {
      case "start": action = { type: "begin" }; break;
      case "stop": action = v.canSkipAhead && p.checkpoint !== "ignore" ? { type: "checkpoint" } : { type: "begin" }; break;
      case "listen": action = { type: "listened" }; break;
      case "reflect": action = { type: "reflected" }; break;
      case "try": case "checkpoint": {
        const tries = v.lesson.tries[v.item % v.lesson.tries.length];
        if (v.kind === "checkpoint" && p.checkpoint === "miss") { action = { type: "answer", item: v.item, choice: "notSure" }; break; }
        const miss = p.missLesson2 && v.kind === "try" && lessonsSeen.length === 2 && misses < 2;
        if (miss) misses++;
        const wrong = [0, 1, 2, 3, 4].find((c) => !tries.fits.includes(c))!;
        action = { type: "answer", item: v.item, choice: miss ? wrong : tries.fits[0] };
        break;
      }
    }
    trace.push({ action, view: v });
    s = courseAct(s, action, routines);
  }
  throw new Error("course did not finish in 200 actions");
}

it("course run matches the recorded trace", () => {
  expect(run({ missLesson2: true, checkpoint: "ignore" })).toMatchSnapshot();
});

it("taking an offered checkpoint that fits skips a lesson", () => {
  const r = run({ missLesson2: false, checkpoint: "take" });
  const outcomes = r.trace.map((t) => t.view).filter((v) => v.kind === "stop").map((v) => v.kind === "stop" && v.outcome.kind);
  expect(outcomes).toContain("skipped");
  expect(r).toMatchSnapshot();
});

it("a checkpoint answered 'not sure' stops kindly and the course carries on", () => {
  const r = run({ missLesson2: false, checkpoint: "miss" });
  const outcomes = r.trace.map((t) => t.view).filter((v) => v.kind === "stop").map((v) => v.kind === "stop" && v.outcome.kind);
  expect(outcomes).toContain("checkpointStopped");
  expect(r).toMatchSnapshot();
});
