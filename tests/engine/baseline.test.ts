import { describe, expect, it } from "vitest";
import {
  FRESH_BASELINE,
  ITEMS_PER_GROUP,
  MOST_PER_DOMAIN,
  START_DIFFICULTY,
  baselineAct,
  baselineProfile,
  baselineReturn,
  baselineView,
  nextItem,
  type Bank,
  type BaselineState,
} from "@/lib/engine/baseline";
import type { Item } from "@/lib/engine/types";

/** Five questions per domain, one at each difficulty. Option 0 always fits. */
const item = (domain: string, difficulty: Item["difficulty"]): Item => ({
  id: `${domain}-${difficulty}`,
  status: "sample",
  domain,
  skillId: domain,
  difficulty,
  type: "choose",
  prompt: { text: "q", spoken: "q" },
  options: [
    { text: "fits", spoken: "fits" },
    { text: "other", spoken: "other" },
  ],
  fits: [0],
  modalities: ["audio", "text"],
  sightFree: true,
});
const DIFFICULTIES = [1, 2, 3, 4, 5] as const;
const BANK: Bank = { domains: ["a", "b"], items: ["a", "b"].flatMap((d) => DIFFICULTIES.map((n) => item(d, n))) };

const started = baselineAct(FRESH_BASELINE, { type: "start" }, BANK);

/** Answer whatever is on screen: "fit", "miss", or "notSure". Carries on through rests. */
function play(s: BaselineState, ...moves: ("fit" | "miss" | "notSure")[]): BaselineState {
  for (const move of moves) {
    if (s.resting) s = baselineAct(s, { type: "carryOn" }, BANK);
    const view = baselineView(s, BANK);
    if (view.kind !== "item") throw new Error(`no question to answer, on ${view.kind}`);
    const choice = move === "notSure" ? "notSure" : move === "fit" ? 0 : 1;
    s = baselineAct(s, { type: "answer", itemId: view.item.id, choice, by: "hand", heardAgain: false }, BANK);
  }
  return s;
}
const asked = (s: BaselineState) => s.answers.map((a) => a.itemId);

describe("adaptive baseline", () => {
  it("starts each domain in the middle", () => {
    expect(baselineView(started, BANK)).toEqual({ kind: "item", item: BANK.items[START_DIFFICULTY - 1] });
  });

  it("steps up after a fitting answer and down after one that doesn't", () => {
    expect(asked(play(started, "fit", "miss"))).toEqual(["a-3", "a-4"]);
    expect(nextItem(play(started, "fit", "miss").answers, BANK)?.id).toBe("a-2"); // a-3 is seen: the gentler of 2 and 5
    expect(asked(play(started, "miss", "fit"))).toEqual(["a-3", "a-2"]);
  });

  it("treats 'not sure' as a step easier", () => {
    expect(asked(play(started, "notSure", "fit"))).toEqual(["a-3", "a-2"]);
  });

  it("ends a domain at the hardest question that fits, or the easiest that doesn't", () => {
    expect(asked(play(started, "fit", "fit", "fit"))).toEqual(["a-3", "a-4", "a-5"]);
    expect(nextItem(play(started, "fit", "fit", "fit").answers, BANK)?.domain).toBe("b");
    expect(nextItem(play(started, "miss", "miss", "miss").answers, BANK)?.domain).toBe("b");
  });

  it("ends a domain after two changes of direction", () => {
    // fit 3, miss 4 (one turn), fit 2 (two turns)
    expect(nextItem(play(started, "fit", "miss", "fit").answers, BANK)?.domain).toBe("b");
  });

  it(`asks no domain more than ${MOST_PER_DOMAIN} questions`, () => {
    // miss 3, fit 2 (one turn), then 3 is seen so 4 fits, then 5 fits: still one turn
    const s = play(started, "miss", "fit", "fit", "fit");
    expect(s.answers).toHaveLength(MOST_PER_DOMAIN);
    expect(nextItem(s.answers, BANK)?.domain).toBe("b");
  });

  it("moves to the next domain when one runs out of questions", () => {
    const thin: Bank = { domains: ["a", "b"], items: [item("a", 3), item("b", 3)] };
    let s = baselineAct(FRESH_BASELINE, { type: "start" }, thin);
    s = baselineAct(s, { type: "answer", itemId: "a-3", choice: 0, by: "hand", heardAgain: false }, thin);
    expect(baselineView(s, thin)).toEqual({ kind: "item", item: thin.items[1] });
  });

  it("is done when every domain is", () => {
    const s = play(started, "fit", "fit", "fit", "miss", "miss", "miss");
    expect(baselineView(s, BANK)).toEqual({ kind: "done" });
  });

  it("ignores answers to questions no longer in the bank", () => {
    const s = { ...started, answers: [{ itemId: "gone", choice: 0, by: "hand" as const, heardAgain: false }] };
    expect(baselineView(s, BANK)).toEqual({ kind: "item", item: BANK.items[START_DIFFICULTY - 1] });
  });
});

describe("baseline shell", () => {
  it("starts on the intro", () => {
    expect(baselineView(FRESH_BASELINE, BANK)).toEqual({ kind: "intro" });
  });

  it("rests after each full group, then carries on", () => {
    let s = play(started, ...Array<"fit">(ITEMS_PER_GROUP).fill("fit"));
    expect(baselineView(s, BANK)).toEqual({ kind: "rest" });
    s = baselineAct(s, { type: "carryOn" }, BANK);
    expect(baselineView(s, BANK).kind).toBe("item");
  });

  it("never rests after the last question", () => {
    const s = play(started, "fit", "fit", "fit", "miss", "miss", "miss");
    expect(s.resting).toBe(false);
  });

  it("only takes an answer to the question on screen", () => {
    const wrongItem = baselineAct(started, { type: "answer", itemId: "b-3", choice: 0, by: "hand", heardAgain: false }, BANK);
    expect(wrongItem).toBe(started);
    const once = play(started, "fit");
    const twice = baselineAct(once, { type: "answer", itemId: "a-3", choice: 0, by: "hand", heardAgain: false }, BANK);
    expect(twice).toBe(once); // a doubled tap answers once
  });

  it("takes a break on the same question and comes back to it", () => {
    let s = play(started, "fit");
    s = baselineAct(s, { type: "takeBreak" }, BANK);
    expect(baselineView(s, BANK)).toEqual({ kind: "break" });
    expect(baselineAct(s, { type: "answer", itemId: "a-4", choice: 0, by: "hand", heardAgain: false }, BANK)).toBe(s);
    s = baselineAct(s, { type: "carryOn" }, BANK);
    expect(baselineView(s, BANK)).toEqual({ kind: "item", item: BANK.items[3] });
  });

  it("returning mid-way opens on the break screen; a rest or the intro stays as it was", () => {
    expect(baselineView(baselineReturn(play(started, "fit"), BANK), BANK)).toEqual({ kind: "break" });
    expect(baselineReturn(FRESH_BASELINE, BANK)).toBe(FRESH_BASELINE);
  });

  it("ignores a break before starting", () => {
    expect(baselineAct(FRESH_BASELINE, { type: "takeBreak" }, BANK)).toBe(FRESH_BASELINE);
  });
});

describe("baseline profile", () => {
  const levels = (s: BaselineState) => baselineProfile(s.answers, BANK).domains.map((d) => [d.domain, d.level]);

  it("places each domain by the hardest question that fitted, in words with a reason", () => {
    const s = play(started, "fit", "fit", "fit", "miss", "miss", "miss");
    expect(levels(s)).toEqual([
      ["a", "ready"],
      ["b", "starting"],
    ]);
    for (const d of baselineProfile(s.answers, BANK).domains) expect(d.reason).toMatch(/^[A-Z].+\.$/);
  });

  it("gives the middle levels for a mixed run", () => {
    expect(levels(play(started, "fit", "miss", "fit"))).toEqual([["a", "building"]]); // fit 3, miss 4, fit 2
    expect(levels(play(started, "fit", "fit", "miss"))).toEqual([["a", "confident"]]); // fit 3, fit 4, miss 5
  });

  it("leaves out domains with no answers yet", () => {
    expect(baselineProfile([], BANK).domains).toEqual([]);
  });

  it("notes how the person liked to answer, only once there is enough to go on", () => {
    const by = (voice: boolean, heardAgain: boolean) => ({ itemId: "a-3", choice: 0, by: voice ? ("voice" as const) : ("hand" as const), heardAgain });
    expect(baselineProfile([by(true, true), by(true, true)], BANK).observations).toEqual([]);
    expect(baselineProfile([by(true, false), by(true, true), by(false, true), by(false, false)], BANK).observations).toEqual([
      "Liked to answer by speaking.",
      "Often liked to hear a question again.",
    ]);
    expect(baselineProfile([by(false, false), by(false, false), by(true, false)], BANK).observations).toEqual([]);
  });
});
