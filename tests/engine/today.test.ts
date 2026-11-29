import { describe, expect, it } from "vitest";
import { tasks } from "@/data";
import { act, freshDay, openToday, view, type TodayAction, type TodayState } from "@/lib/engine/today";
import type { Task } from "@/lib/engine/types";

const DAY = "2026-11-29";
const breakfast = tasks.filter((t) => t.id === "breakfast");
const breakfastAndTeeth = tasks.filter((t) => t.id === "breakfast" || t.id === "teeth");

function run(s: TodayState, actions: TodayAction[], list: readonly Task[] = breakfast, day = DAY) {
  return actions.reduce((state, a) => act(state, a, list, day), s);
}

function text(s: TodayState, list: readonly Task[] = breakfast) {
  const v = view(s, list);
  return v.kind === "step" ? v.text : v.kind;
}

describe("a full pass through Make breakfast", () => {
  it("offers one step at a time, in a sensible order, and ends quietly", () => {
    let s = openToday(undefined, breakfast, DAY);
    const seen: string[] = [];
    while (view(s, breakfast).kind === "step") {
      seen.push(text(s));
      s = act(s, "done", breakfast, DAY);
    }
    expect(seen).toEqual([
      "Walk to the kitchen",
      "Open the fridge",
      "Get a bowl",
      "Take out the milk",
      "Pour cereal into the bowl",
      "Pour in the milk",
      "Sit down and eat",
      "Put the bowl in the sink",
    ]);
    expect(view(s, breakfast)).toEqual({ kind: "finished", line: "That's breakfast done." });
    expect(s.finishedToday).toEqual(["breakfast"]);
  });

  it("calls the first step first, and later ones next", () => {
    const s = openToday(undefined, breakfast, DAY);
    expect(view(s, breakfast)).toMatchObject({ first: true });
    expect(view(run(s, ["done"]), breakfast)).toMatchObject({ first: false });
  });

  it("raises the starting point after three steps in a row", () => {
    const s = run(openToday(undefined, breakfast, DAY), Array(8).fill("done"));
    expect(s.steady.breakfast.level).toBe(2);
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

describe("make it smaller", () => {
  it("replaces a step with its finer sub-steps, then moves on", () => {
    let s = run(openToday(undefined, breakfast, DAY), ["smaller"]);
    expect(text(s)).toBe("Stand up");
    s = run(s, ["done"]);
    expect(text(s)).toBe("Take one step toward the door");
    s = run(s, ["done"]);
    expect(text(s)).toBe("Open the fridge");
    expect(s.done.breakfast).toEqual(["walk-to-kitchen"]);
  });

  it("says a step with no finer version in simpler words", () => {
    const s = run(openToday(undefined, breakfast, DAY), ["done", "smaller"]);
    expect(text(s)).toBe("Pull the fridge door open");
  });

  it("says a sub-step in simpler words when asked again", () => {
    const s = run(openToday(undefined, breakfast, DAY), ["smaller", "smaller"]);
    expect(text(s)).toBe("Get up from where you are");
  });

  it("twice in a row moves the starting point back down", () => {
    const start = { ...openToday(undefined, breakfast, DAY) };
    start.steady = { breakfast: { level: 1, doneInARow: 0, smallerInARow: 0, lastActive: DAY } };
    expect(run(start, ["smaller", "smaller"]).steady.breakfast.level).toBe(0);
  });
});

describe("say it again", () => {
  it("uses the simpler wording", () => {
    expect(text(run(openToday(undefined, breakfast, DAY), ["again"]))).toBe("Go to the kitchen");
  });

  it("goes back to the plain wording on the next step", () => {
    expect(text(run(openToday(undefined, breakfast, DAY), ["again", "done"]))).toBe("Open the fridge");
  });
});

describe("not now", () => {
  it("offers a different task with no other change, keeping progress", () => {
    const s = run(openToday(undefined, breakfastAndTeeth, DAY), ["done", "notNow"], breakfastAndTeeth);
    expect(view(s, breakfastAndTeeth)).toMatchObject({ kind: "step", task: { id: "teeth" } });
    expect(s.done.breakfast).toEqual(["walk-to-kitchen"]);
    expect(s.skips).toEqual({ "open-fridge": 1 });
  });

  it("offers the finer version of a step skipped twice", () => {
    const s = run(openToday(undefined, breakfastAndTeeth, DAY), ["notNow", "notNow", "notNow", "notNow"], breakfastAndTeeth);
    expect(s.current).toMatchObject({ stepId: "walk-to-kitchen", finerIndex: 0 });
    expect(text(s, breakfastAndTeeth)).toBe("Stand up");
  });

  it("rests when there is nothing else to offer, and can start again", () => {
    const s = run(openToday(undefined, breakfast, DAY), ["notNow"]);
    expect(view(s, breakfast)).toEqual({ kind: "rest" });
    expect(text(run(s, ["start"]))).toBe("Walk to the kitchen");
  });
});

describe("across days", () => {
  it("starts a new day clean, at the raised starting point", () => {
    const yesterday = run(openToday(undefined, breakfast, "2026-11-28"), Array(8).fill("done"), breakfast, "2026-11-28");
    const s = openToday(yesterday, breakfast, DAY);
    expect(s.finishedToday).toEqual([]);
    expect(s.done.breakfast).toEqual(["walk-to-kitchen", "open-fridge"]);
    expect(text(s)).toBe("Get a bowl");
  });

  it("starts one level lower after two missed days", () => {
    const saved = run(openToday(undefined, breakfast, "2026-11-26"), Array(8).fill("done"), breakfast, "2026-11-26");
    const s = openToday(saved, breakfast, DAY);
    expect(s.steady.breakfast.level).toBe(1);
    expect(text(s)).toBe("Open the fridge");
  });

  it("keeps today's place when reopened the same day", () => {
    const s = run(openToday(undefined, breakfast, DAY), ["done", "done"]);
    expect(openToday(s, breakfast, DAY)).toEqual(s);
  });
});

describe("choosing a task", () => {
  it("prefers a task the person started recently", () => {
    const s = openToday({ ...freshDay(DAY), lastStarted: { teeth: "2026-11-28" } }, breakfastAndTeeth, DAY);
    expect(s.current?.taskId).toBe("teeth");
  });

  it("drops a saved step that no longer exists in the data", () => {
    const saved = { ...freshDay(DAY), current: { taskId: "gone", stepId: "gone" } };
    expect(openToday(saved, breakfast, DAY).current?.stepId).toBe("walk-to-kitchen");
  });

  it("says everything is done when every task is finished", () => {
    const s = run(openToday(undefined, breakfast, DAY), [...Array(8).fill("done"), "start"]);
    expect(view(s, breakfast)).toEqual({ kind: "allDone" });
  });
});

describe("ease weights and history", () => {
  it("uses the person's ease weights to choose a first step", () => {
    // Even weights: "Take off your nightclothes" (physical 2, sensory 1) is easiest.
    expect(text(openToday(undefined, tasks, DAY), tasks)).toBe("Take off your nightclothes");
    // If moving about counts a lot, the less physical "Pick out today's clothes" wins.
    const weights = { vague: 0.5, physical: 3, novel: 1, sensory: 1 };
    expect(text(openToday(undefined, tasks, DAY, weights), tasks)).toBe("Pick out today's clothes");
  });

  it("records each day a task was started, once per day", () => {
    let s = run(openToday(undefined, breakfast, "2026-11-28"), ["done", "done"], breakfast, "2026-11-28");
    s = run(openToday(s, breakfast, DAY), ["done"]);
    expect(s.history?.breakfast).toEqual(["2026-11-28", DAY]);
  });

  it("keeps only the recent days", () => {
    let s = openToday(undefined, breakfast, "2026-11-01");
    for (let d = 1; d <= 20; d++) {
      const day = `2026-11-${String(d).padStart(2, "0")}`;
      s = run(openToday(s, breakfast, day), ["done"], breakfast, day);
    }
    expect(s.history?.breakfast).toHaveLength(14);
    expect(s.history?.breakfast.at(-1)).toBe("2026-11-20");
  });
});
