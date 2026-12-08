import { describe, expect, it } from "vitest";
import { satisfiesHard, schedule, type Problem } from "@/core/csp.ts";
import { conceptGraph, diagnosticDone, freshKnowledge, fringe, infer, learningPath, nextConcept, type Concept } from "@/core/learning.ts";
import { personalNodes, smallerSteps, startingDone, templateNodes, type TaskType } from "@/core/tasks.ts";
import { Frontier } from "@/core/dag.ts";
import { prng } from "./prng";

const H = 60;
const week: Problem = {
  checkIns: [
    { id: "a", notifies: ["user", "caregiver"] },
    { id: "b", notifies: ["caregiver"] },
    { id: "c", after: "a", notifies: ["user"] },
  ],
  caregiverFree: [{ start: 17 * H, end: 20 * H }],
  userBusy: [{ start: 18 * H, end: 19 * H }],
};

describe("CSP check-ins", () => {
  it("finds a schedule that meets every hard rule", () => {
    const r = schedule(week);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(satisfiesHard(week, r.times)).toBe(true);
      expect(r.times.c).toBeGreaterThan(r.times.a);
    }
  });
  it("names availability when there is no free time at all", () => {
    expect(schedule({ ...week, caregiverFree: [] })).toEqual({ ok: false, blocking: "availability" });
  });
  it("names the per-day limit when everything is pinned to one day", () => {
    const p: Problem = {
      checkIns: ["a", "b", "c"].map((id) => ({ id, day: 0, notifies: ["user"] as const })),
      caregiverFree: [{ start: 0, end: 1440 }],
      userBusy: [],
    };
    expect(schedule(p)).toEqual({ ok: false, blocking: "perDay" });
  });
  it("names the gap when two fixed-day check-ins cannot be 90 minutes apart", () => {
    const p: Problem = {
      checkIns: ["a", "b"].map((id) => ({ id, day: 0, notifies: ["caregiver"] as const })),
      caregiverFree: [{ start: 9 * H, end: 10 * H }],
      userBusy: [],
    };
    expect(schedule(p)).toEqual({ ok: false, blocking: "gap" });
  });
  it("property: any schedule it returns meets every hard rule (40 random weeks)", () => {
    const rand = prng(21);
    for (let t = 0; t < 40; t++) {
      const start = (8 + Math.floor(rand() * 8)) * H;
      const p: Problem = {
        checkIns: Array.from({ length: 1 + Math.floor(rand() * 6) }, (_, i) => ({
          id: `c${i}`,
          day: rand() < 0.3 ? Math.floor(rand() * 7) : undefined,
          after: i > 0 && rand() < 0.3 ? `c${i - 1}` : undefined,
          notifies: rand() < 0.5 ? (["user", "caregiver"] as const) : (["caregiver"] as const),
        })),
        caregiverFree: [{ start, end: start + (1 + Math.floor(rand() * 4)) * H }],
        userBusy: rand() < 0.5 ? [{ start, end: start + H }] : [],
      };
      const r = schedule(p);
      if (r.ok) expect(satisfiesHard(p, r.times)).toBe(true);
    }
  });
});

// a -> b -> c, a -> d (sample graph)
const concepts: Concept[] = [
  { id: "a", needs: [], difficulty: 1 },
  { id: "b", needs: ["a"], difficulty: 2 },
  { id: "c", needs: ["b"], difficulty: 3 },
  { id: "d", needs: ["a"], difficulty: 1 },
];
const g = conceptGraph(concepts);

describe("learning diagnostic", () => {
  it("asks first about the concept that splits the graph most evenly", () => {
    expect(nextConcept(g, freshKnowledge(g))).toBe("b");
  });
  it("two fits mark the concept and its prerequisites known", () => {
    const k = infer(g, freshKnowledge(g), "b", [true, true]);
    expect(k).toMatchObject({ a: "known", b: "known", c: "unresolved", d: "unresolved" });
  });
  it("two misses mark the concept and what builds on it unknown", () => {
    const k = infer(g, freshKnowledge(g), "b", [false, false]);
    expect(k).toMatchObject({ a: "unresolved", b: "unknown", c: "unknown" });
  });
  it("split answers ask a third item, and a still-split answer stays unresolved", () => {
    expect(infer(g, freshKnowledge(g), "b", [true, false])).toBe("ask");
    const k = infer(g, freshKnowledge(g), "b", [true, false, true]);
    expect(k).not.toBe("ask");
    if (k !== "ask") expect(k.b).toBe("known");
  });
  it("an answer that is still split after every item leaves the concept unresolved", () => {
    const k = infer(g, freshKnowledge(g), "b", [true, false, true, false]);
    expect(k).not.toBe("ask");
    if (k !== "ask") expect(k).toEqual(freshKnowledge(g));
  });
  it("inference only travels one way: fits go down to prerequisites, misses go up to what builds on it", () => {
    const fit = infer(g, freshKnowledge(g), "b", [true, true]);
    const miss = infer(g, freshKnowledge(g), "b", [false, false]);
    if (fit === "ask" || miss === "ask") throw new Error("expected settled");
    expect(fit.c).toBe("unresolved"); // knowing b says nothing about c
    expect(miss.a).toBe("unresolved"); // not knowing b says nothing about a
    expect(fit.d).toBe("unresolved");
    expect(miss.d).toBe("unresolved"); // a sibling branch is never touched
  });
  it("a miss never un-learns a concept already known", () => {
    const known = { a: "known", b: "unresolved", c: "known", d: "unresolved" } as const;
    const k = infer(g, known, "b", [false, false]);
    if (k === "ask") throw new Error("expected settled");
    expect(k).toMatchObject({ a: "known", b: "unknown", c: "known" });
  });
  it("stops at the item budget or when nothing is unresolved", () => {
    expect(diagnosticDone(freshKnowledge(g), 12)).toBe(true);
    expect(diagnosticDone(freshKnowledge(g), 3)).toBe(false);
  });
  it("fringe and path: easiest ready concept first, prerequisites before", () => {
    const k = { a: "known", b: "unknown", c: "unknown", d: "unresolved" } as const;
    expect(fringe(g, k)).toEqual(["b", "d"]);
    expect(learningPath(g, k)).toEqual(["d", "b", "c"]);
  });
  it("property: the path respects prerequisites on random concept graphs", () => {
    const rand = prng(13);
    for (let t = 0; t < 50; t++) {
      const cs: Concept[] = Array.from({ length: 15 }, (_, i) => ({
        id: `k${String(i).padStart(2, "0")}`,
        needs: i && rand() < 0.7 ? [`k${String(Math.floor(rand() * i)).padStart(2, "0")}`] : [],
        difficulty: 1 + Math.floor(rand() * 3),
      }));
      const gg = conceptGraph(cs);
      const path = learningPath(gg, freshKnowledge(gg));
      expect(path.length).toBe(cs.length);
      const pos = new Map(path.map((id, i) => [id, i]));
      for (const c of cs) for (const p of c.needs) expect(pos.get(p)!).toBeLessThan(pos.get(c.id)!);
    }
  });
});

const tidy: TaskType = {
  id: "t",
  name: "Test",
  steps: [
    { id: "s1", label: "One", alt: "1", ease: { vague: 0, physical: 1, novel: 0, sensory: 0 }, needs: [] },
    {
      id: "s2",
      label: "Two",
      alt: "2",
      ease: { vague: 1, physical: 1, novel: 0, sensory: 0 },
      needs: ["s1"],
      finer: [
        { id: "s2a", label: "Two a", alt: "2a", ease: { vague: 0, physical: 1, novel: 0, sensory: 0 } },
        { id: "s2b", label: "Two b", alt: "2b", ease: { vague: 0, physical: 1, novel: 0, sensory: 0 } },
      ],
    },
    { id: "s3", label: "Three", alt: "3", ease: { vague: 0, physical: 1, novel: 0, sensory: 0 }, needs: ["s2"] },
  ],
};

describe("task overlay", () => {
  it("authored smaller steps replace a step in order", () => {
    const nodes = personalNodes(tidy, ["s2"]);
    expect(nodes.map((n) => n.id)).toEqual(["s1", "s2a", "s2b", "s3"]);
    expect(nodes.find((n) => n.id === "s3")!.needs).toEqual(["s2b"]);
    expect(templateNodes(tidy).length).toBe(3); // template untouched
  });
  it("a step with no smaller steps gets the generic split ending in itself", () => {
    const sub = smallerSteps(tidy.steps[0]);
    expect(sub.map((n) => n.label)).toEqual(["Get ready to start", "Get close to where it happens", "Find the first thing you need", "One"]);
  });
  it("MVT level 2 starts at the second ladder step, even after it is split", () => {
    const plain = templateNodes(tidy);
    expect(new Frontier(plain, startingDone(tidy, plain, 2)).available()).toEqual(["s2"]);
    const split = personalNodes(tidy, ["s2"]);
    expect(new Frontier(split, startingDone(tidy, split, 2)).available()).toEqual(["s2a"]);
  });
});
