import { describe, expect, it } from "vitest";
import { tasks } from "@/data";
import { act, freshDay, openToday, view, type TodayAction, type TodayState } from "@/lib/engine/today";
import type { Task } from "@/lib/engine/types";

// Rules under test: ALGORITHMS.md 1-5 through src/core, as decided in the restructure design doc.
const DAY = "2026-11-29";
const breakfast = tasks.filter((t) => t.id === "breakfast");
const breakfastAndTeeth = tasks.filter((t) => t.id === "breakfast" || t.id === "teeth");
const days = (from: number, n: number) => Array.from({ length: n }, (_, i) => `2026-11-${String(from + i).padStart(2, "0")}`);

function run(s: TodayState, actions: TodayAction[], list: readonly Task[] = breakfast, day = DAY) {
  return actions.reduce((state, a) => act(state, a, list, day), s);
}

function text(s: TodayState, list: readonly Task[] = breakfast) {
  const v = view(s, list);
  return v.kind === "step" ? v.text : v.kind;
}

/** Open each day and finish every step offered. */
function finishDays(list: readonly Task[], ds: string[], s?: TodayState) {
  let state = s;
  for (const d of ds) {
    state = openToday(state, list, d);
    for (let n = 0; n < 50 && view(state, list).kind === "step"; n++) state = act(state, "done", list, d);
  }
  return state!;
}

describe("a full pass through Make breakfast", () => {
  it("offers every step once, never before what it needs, and ends quietly", () => {
    let s = openToday(undefined, breakfast, DAY);
    const seen: string[] = [];
    while (view(s, breakfast).kind === "step") {
      const id = s.current!.stepId;
      const step = breakfast[0].steps.find((x) => x.id === id)!;
      for (const need of step.needs) expect(seen).toContain(need);
      seen.push(id);
      s = act(s, "done", breakfast, DAY);
    }
    expect(seen.sort()).toEqual(breakfast[0].steps.map((x) => x.id).sort());
    expect(view(s, breakfast)).toEqual({ kind: "finished", line: "That's breakfast done." });
    expect(s.finishedToday).toEqual(["breakfast"]);
  });

  it("picks the easiest ready step: 'Get a bowl' before 'Open the fridge'", () => {
    expect(text(run(openToday(undefined, breakfast, DAY), ["done"]))).toBe("Get a bowl");
  });

  it("calls the first step first, and later ones next", () => {
    const s = openToday(undefined, breakfast, DAY);
    expect(view(s, breakfast)).toMatchObject({ first: true });
    expect(view(run(s, ["done"]), breakfast)).toMatchObject({ first: false });
  });

  it("counts the step's place in this person's version of the task, smaller steps included", () => {
    const s = openToday(undefined, breakfast, DAY);
    expect(view(s, breakfast)).toMatchObject({ place: 1, of: 8 });
    expect(view(run(s, ["done"]), breakfast)).toMatchObject({ place: 2, of: 8 });
    // Splitting "Go to the kitchen" into its smaller steps adds them to the count.
    const split = view(run(s, ["smaller"]), breakfast);
    expect(split.kind === "step" && split.of).toBeGreaterThan(8);
    expect(split).toMatchObject({ place: 1 });
  });

  it("says why in one plain sentence, with no numbers", () => {
    const v = view(openToday(undefined, breakfast, DAY), breakfast);
    expect(v.kind === "step" && v.why).toMatch(/^It is the easiest thing to start right now\./);
    expect(v.kind === "step" && v.why).not.toMatch(/\d/);
  });

  it("gives every new stone a different outline from the one before", () => {
    let s = openToday(undefined, breakfast, DAY);
    const shapes: number[] = [];
    for (const a of ["smaller", "done", "done", "done", "done"] as const) {
      const v = view(s, breakfast);
      if (v.kind === "step") shapes.push(v.shapeIndex % 5);
      s = act(s, a, breakfast, DAY);
    }
    shapes.forEach((shape, i) => i > 0 && expect(shape).not.toBe(shapes[i - 1]));
  });
});

describe("MVT entry point", () => {
  it("counts at most one success a day: a whole task in one day does not move it", () => {
    expect(finishDays(breakfast, [DAY]).mvt.breakfast.level).toBe(1);
  });

  it("moves in one step after three days in a row, and starts there", () => {
    const s = finishDays(breakfast, days(1, 3));
    expect(s.mvt.breakfast.level).toBe(2);
    const next = openToday(s, breakfast, "2026-11-04");
    expect(next.done.breakfast).toEqual(["walk-to-kitchen"]); // the frontier starts at "Open the fridge"
  });

  it("moves back one step, kindly, after more than three quiet days", () => {
    const s = openToday(finishDays(breakfast, days(1, 3)), breakfast, "2026-11-08");
    expect(s.mvt.breakfast.level).toBe(1);
    expect(text(s)).toBe("Walk to the kitchen");
  });

  it("moves back after three 'not now's in a row on the entry step", () => {
    const D = 2 * 86_400_000; // two days apart, so the step does not split before the third
    let s: TodayState = { ...freshDay(DAY), mvt: { breakfast: { level: 2, sigma: 0, fails: 0, lastSuccess: DAY } }, done: { breakfast: ["walk-to-kitchen"] } };
    for (const now of [0, D, 2 * D]) {
      s = act({ ...s, current: { taskId: "breakfast", stepId: "open-fridge" } }, "notNow", breakfast, DAY, undefined, { now, hour: 12 });
      if (now < 2 * D) expect(s.mvt.breakfast.level).toBe(2);
    }
    expect(s.mvt.breakfast.level).toBe(1);
  });
});

describe("make it smaller", () => {
  it("replaces a step with its authored smaller steps, then moves on", () => {
    let s = run(openToday(undefined, breakfast, DAY), ["smaller"]);
    expect(text(s)).toBe("Stand up");
    s = run(s, ["done"]);
    expect(text(s)).toBe("Take one step toward the door");
    s = run(s, ["done"]);
    expect(text(s)).toBe("Get a bowl");
    expect(s.done.breakfast).toEqual(["breakfast-stand-up", "breakfast-one-step"]);
  });

  it("uses the generic split for a step with no smaller steps of its own", () => {
    const s = run(openToday(undefined, breakfast, DAY), ["done", "done", "smaller"]);
    expect(text(s)).toBe("Get ready to start");
    expect(s.splits.breakfast).toEqual(["open-fridge"]);
  });

  it("says a smaller step in simpler words when asked again", () => {
    const s = run(openToday(undefined, breakfast, DAY), ["smaller", "smaller"]);
    expect(text(s)).toBe("Get up from where you are");
  });

  it("adds one to the step's decayed score", () => {
    expect(run(openToday(undefined, breakfast, DAY), ["smaller"]).decay["breakfast/walk-to-kitchen"].D).toBe(1);
  });

  it("merges back on a later day after three successes in a row", () => {
    let s = run(openToday(undefined, breakfast, DAY), ["smaller", "done", "done"]);
    s = finishDays(breakfast, ["2026-11-30"], s); // two more pieces done: five wins in a row
    expect(s.splits.breakfast).toEqual(["walk-to-kitchen"]);
    expect(openToday(s, breakfast, "2026-12-01").splits.breakfast).toEqual([]);
  });
});

describe("say it again", () => {
  it("uses the simpler wording", () => {
    expect(text(run(openToday(undefined, breakfast, DAY), ["again"]))).toBe("Go to the kitchen");
  });

  it("goes back to the plain wording on the next step", () => {
    expect(text(run(openToday(undefined, breakfast, DAY), ["again", "done"]))).toBe("Get a bowl");
  });
});

describe("not now", () => {
  it("offers a different task with no comment, keeping progress", () => {
    const s = run(openToday(undefined, breakfastAndTeeth, DAY), ["done", "notNow"], breakfastAndTeeth);
    expect(view(s, breakfastAndTeeth)).toMatchObject({ kind: "step", task: { id: "teeth" } });
    expect(s.done.breakfast).toEqual(["walk-to-kitchen"]);
    expect(Object.keys(s.skips)).toEqual(["breakfast/get-bowl"]);
    expect(s.outcomes.breakfast).toEqual([true, false]);
  });

  it("twice on the same day splits the step, which comes back smaller", () => {
    const s = run(openToday(undefined, breakfastAndTeeth, DAY), ["notNow", "notNow", "notNow", "notNow"], breakfastAndTeeth);
    expect(s.splits.breakfast).toEqual(["walk-to-kitchen"]);
    expect(text(s, breakfastAndTeeth)).toBe("Stand up");
  });

  it("twice a week apart does not split", () => {
    let s = run(openToday(undefined, breakfast, DAY), ["notNow"]);
    s = run(openToday(s, breakfast, "2026-12-06"), ["notNow"], breakfast, "2026-12-06");
    expect(s.splits.breakfast ?? []).toEqual([]);
  });

  it("rests when there is nothing else to offer, and can start again", () => {
    const s = run(openToday(undefined, breakfast, DAY), ["notNow"]);
    expect(text(s)).toBe("Walk to the kitchen"); // the only task comes back; never locked out
    expect(text(run(s, ["start"]))).toBe("Walk to the kitchen");
  });
});

describe("across days", () => {
  it("starts a new day clean", () => {
    const yesterday = finishDays(breakfast, ["2026-11-28"]);
    const s = openToday(yesterday, breakfast, DAY);
    expect(s.finishedToday).toEqual([]);
    expect(text(s)).toBe("Walk to the kitchen");
  });

  it("keeps today's place when reopened the same day", () => {
    const s = run(openToday(undefined, breakfast, DAY), ["done", "done"]);
    expect(openToday(s, breakfast, DAY)).toEqual(s);
  });

  it("keeps the history of a version 1 save and starts the rest fresh", () => {
    const old = { version: 1 as const, day: "2026-11-28", lastStarted: { breakfast: "2026-11-28" }, history: { breakfast: ["2026-11-28"] } };
    const s = openToday(old, breakfast, DAY);
    expect(s.version).toBe(2);
    expect(s.history).toEqual({ breakfast: ["2026-11-28"] });
    expect(text(s)).toBe("Walk to the kitchen");
  });
});

describe("choosing a task", () => {
  it("drops a saved step that no longer exists in the data", () => {
    const saved = { ...freshDay(DAY), current: { taskId: "gone", stepId: "gone" } };
    expect(openToday(saved, breakfast, DAY).current?.stepId).toBe("walk-to-kitchen");
  });

  it("says everything is done when every task is finished", () => {
    const s = run(finishDays(breakfast, [DAY]), ["start"]);
    expect(view(s, breakfast)).toEqual({ kind: "allDone" });
  });

  it("uses the person's ease weights as friction multipliers", () => {
    // Even weights: "Take off your nightclothes" (physical 2, sensory 1) is easiest.
    expect(text(openToday(undefined, tasks, DAY), tasks)).toBe("Take off your nightclothes");
    // If moving about counts a lot, the less physical "Pick out today's clothes" wins.
    const weights = { vague: 0.5, physical: 3, novel: 1, sensory: 1 };
    expect(text(openToday(undefined, tasks, DAY, weights), tasks)).toBe("Pick out today's clothes");
  });
});

describe("history", () => {
  it("records each day a task was started, once per day", () => {
    let s = run(openToday(undefined, breakfast, "2026-11-28"), ["done", "done"], breakfast, "2026-11-28");
    s = run(openToday(s, breakfast, DAY), ["done"]);
    expect(s.history?.breakfast).toEqual(["2026-11-28", DAY]);
  });

  it("keeps only the recent days", () => {
    let s = openToday(undefined, breakfast, "2026-11-01");
    for (const day of days(1, 20)) s = run(openToday(s, breakfast, day), ["done"], breakfast, day);
    expect(s.history?.breakfast).toHaveLength(14);
    expect(s.history?.breakfast.at(-1)).toBe("2026-11-20");
  });
});
