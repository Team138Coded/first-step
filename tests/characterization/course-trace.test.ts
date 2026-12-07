import { expect, it } from "vitest";
import { courseAct, courseView, freshCourse, type CourseAction, type CourseState } from "@/lib/engine/course";
import { routines } from "./fixtures";

// Every answer fits, except the 2nd lesson's first two answers, which miss.
it("course run matches the recorded trace", () => {
  let s: CourseState = freshCourse(routines, "building");
  const lessonsSeen: string[] = [];
  let misses = 0;
  const trace: { action: CourseAction; view: ReturnType<typeof courseView> }[] = [];

  for (let n = 0; n < 200; n++) {
    const v = courseView(s, routines);
    // The last lesson ends on its stop point with no next lesson; that is the end of the run.
    if (v.kind === "finished" || (v.kind === "stop" && !v.next)) return expect({ trace, end: v }).toMatchSnapshot();
    if ("lesson" in v && lessonsSeen.at(-1) !== v.lesson.id) lessonsSeen.push(v.lesson.id);
    let action: CourseAction;
    switch (v.kind) {
      case "start": case "stop": action = { type: "begin" }; break;
      case "listen": action = { type: "listened" }; break;
      case "reflect": action = { type: "reflected" }; break;
      case "try": case "checkpoint": {
        const tries = v.lesson.tries[v.item % v.lesson.tries.length];
        const miss = v.kind === "try" && lessonsSeen.length === 2 && misses < 2;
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
});
