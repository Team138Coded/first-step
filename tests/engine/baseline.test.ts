import { describe, expect, it } from "vitest";
import {
  FRESH_BASELINE,
  ITEMS_PER_GROUP,
  baselineAct,
  baselineReturn,
  baselineView,
  type BaselineState,
} from "@/lib/engine/baseline";

const COUNT = ITEMS_PER_GROUP + 1;
const answer = (s: BaselineState, choice: number | "notSure" = 0) =>
  baselineAct(s, { type: "answer", itemId: `q${s.answers.length}`, choice }, COUNT);

describe("baseline shell", () => {
  it("starts on the intro, then the first question", () => {
    expect(baselineView(FRESH_BASELINE, COUNT)).toEqual({ kind: "intro" });
    const s = baselineAct(FRESH_BASELINE, { type: "start" }, COUNT);
    expect(baselineView(s, COUNT)).toEqual({ kind: "item", index: 0 });
  });

  it("rests after each full group, then carries on", () => {
    let s = baselineAct(FRESH_BASELINE, { type: "start" }, COUNT);
    for (let i = 0; i < ITEMS_PER_GROUP; i++) s = answer(s);
    expect(baselineView(s, COUNT)).toEqual({ kind: "rest" });
    s = baselineAct(s, { type: "carryOn" }, COUNT);
    expect(baselineView(s, COUNT)).toEqual({ kind: "item", index: ITEMS_PER_GROUP });
  });

  it("never rests after the last question", () => {
    let s = baselineAct(FRESH_BASELINE, { type: "start" }, ITEMS_PER_GROUP);
    for (let i = 0; i < ITEMS_PER_GROUP; i++) s = answer(s);
    expect(baselineView(s, ITEMS_PER_GROUP)).toEqual({ kind: "done" });
  });

  it("keeps 'not sure' as an answer, so the place moves on", () => {
    const s = answer(baselineAct(FRESH_BASELINE, { type: "start" }, COUNT), "notSure");
    expect(s.answers).toEqual([{ itemId: "q0", choice: "notSure" }]);
  });

  it("takes a break on the same question and comes back to it", () => {
    let s = answer(baselineAct(FRESH_BASELINE, { type: "start" }, COUNT));
    s = baselineAct(s, { type: "takeBreak" }, COUNT);
    expect(baselineView(s, COUNT)).toEqual({ kind: "break" });
    expect(answer(s)).toBe(s); // no answering from the break screen
    s = baselineAct(s, { type: "carryOn" }, COUNT);
    expect(baselineView(s, COUNT)).toEqual({ kind: "item", index: 1 });
  });

  it("returning mid-way opens on the break screen; a rest or the intro stays as it was", () => {
    const mid = answer(baselineAct(FRESH_BASELINE, { type: "start" }, COUNT));
    expect(baselineView(baselineReturn(mid, COUNT), COUNT)).toEqual({ kind: "break" });
    expect(baselineReturn(FRESH_BASELINE, COUNT)).toBe(FRESH_BASELINE);
  });

  it("ignores a break before starting", () => {
    expect(baselineAct(FRESH_BASELINE, { type: "takeBreak" }, COUNT)).toBe(FRESH_BASELINE);
  });
});
