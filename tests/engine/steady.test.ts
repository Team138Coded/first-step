import { describe, expect, it } from "vitest";
import { FRESH_START, afterDone, afterGap, afterSmaller, missedDays, startingDone, type Steady } from "@/lib/engine/steady";
import type { Task } from "@/lib/engine/types";

const ease = { vague: 0, physical: 0, novel: 0, sensory: 0 };
const task: Task = {
  id: "meal",
  name: "Make a meal",
  activity: "making a meal",
  doneLine: "That's the meal done.",
  steps: [
    { id: "open-fridge", label: "Open the fridge", alt: "", ease, needs: [] },
    { id: "wash-veg", label: "Wash the vegetables", alt: "", ease, needs: ["open-fridge"] },
    { id: "cook", label: "Cook them", alt: "", ease, needs: ["wash-veg"] },
  ],
};
const day = "2026-11-29";

function repeat(times: number, fn: (s: Steady) => Steady, start: Steady = FRESH_START): Steady {
  let s = start;
  for (let i = 0; i < times; i++) s = fn(s);
  return s;
}

describe("afterDone", () => {
  it("rises one level after three steps done in a row", () => {
    expect(repeat(2, (s) => afterDone(s, task, day)).level).toBe(0);
    expect(repeat(3, (s) => afterDone(s, task, day))).toMatchObject({ level: 1, doneInARow: 0 });
  });

  it("needs another three in a row for the next level", () => {
    expect(repeat(5, (s) => afterDone(s, task, day)).level).toBe(1);
    expect(repeat(6, (s) => afterDone(s, task, day)).level).toBe(2);
  });

  it("never rises past the last step", () => {
    expect(repeat(30, (s) => afterDone(s, task, day)).level).toBe(2);
  });

  it("clears the smaller count and remembers the day", () => {
    const s = afterDone({ ...FRESH_START, smallerInARow: 1 }, task, day);
    expect(s).toMatchObject({ smallerInARow: 0, lastActive: day });
  });
});

describe("afterSmaller", () => {
  const atLevel2: Steady = { ...FRESH_START, level: 2 };

  it("drops one level after two smaller taps in a row", () => {
    expect(afterSmaller(atLevel2, task, day).level).toBe(2);
    expect(repeat(2, (s) => afterSmaller(s, task, day), atLevel2)).toMatchObject({ level: 1, smallerInARow: 0 });
  });

  it("breaks a run of done steps", () => {
    const s = afterSmaller({ ...FRESH_START, doneInARow: 2 }, task, day);
    expect(afterDone(s, task, day).level).toBe(0);
  });

  it("a done step in between means they aren't in a row", () => {
    const s = afterSmaller(afterDone(afterSmaller(atLevel2, task, day), task, day), task, day);
    expect(s.level).toBe(2);
  });

  it("never drops below the first step", () => {
    expect(repeat(10, (s) => afterSmaller(s, task, day)).level).toBe(0);
  });
});

describe("missedDays", () => {
  it("counts whole days with nothing in them", () => {
    expect(missedDays("2026-11-29", "2026-11-29")).toBe(0);
    expect(missedDays("2026-11-28", "2026-11-29")).toBe(0);
    expect(missedDays("2026-11-27", "2026-11-29")).toBe(1);
    expect(missedDays("2026-11-26", "2026-11-29")).toBe(2);
  });

  it("works across month and year ends", () => {
    expect(missedDays("2026-12-30", "2027-01-02")).toBe(2);
  });
});

describe("afterGap", () => {
  const atLevel2: Steady = { level: 2, doneInARow: 1, smallerInARow: 0, lastActive: "2026-11-26" };

  it("drops one level after two missed days", () => {
    expect(afterGap(atLevel2, task, "2026-11-29")).toMatchObject({ level: 1, doneInARow: 0, lastActive: "2026-11-29" });
  });

  it("keeps the level after one missed day", () => {
    expect(afterGap(atLevel2, task, "2026-11-28").level).toBe(2);
  });

  it("drops only one level, however long the gap", () => {
    expect(afterGap(atLevel2, task, "2027-03-01").level).toBe(1);
  });

  it("drops only once when opened twice the same day", () => {
    const once = afterGap(atLevel2, task, "2026-11-29");
    expect(afterGap(once, task, "2026-11-29").level).toBe(1);
  });

  it("leaves a brand new task alone", () => {
    expect(afterGap(FRESH_START, task, day)).toEqual({ ...FRESH_START, lastActive: day });
  });

  it("never drops below the first step", () => {
    expect(afterGap({ ...atLevel2, level: 0 }, task, "2026-11-29").level).toBe(0);
  });
});

describe("startingDone", () => {
  it("treats nothing as done at level 0", () => {
    expect(startingDone(task, 0)).toEqual(new Set());
  });

  it("treats the first steps as done at higher levels", () => {
    expect(startingDone(task, 1)).toEqual(new Set(["open-fridge"]));
    expect(startingDone(task, 2)).toEqual(new Set(["open-fridge", "wash-veg"]));
  });

  it("always leaves at least one step", () => {
    expect(startingDone(task, 99).size).toBe(2);
  });
});
