import { describe, expect, it } from "vitest";
import { findCycle } from "@/lib/engine/graph";
import { baselineDomains, baselineItems, tasks, topics } from "@/data";

const FORMATS = ["story", "listen", "picture", "game"];

describe.each(tasks)("task $id", (task) => {
  const subSteps = task.steps.flatMap((s) => s.finer ?? []);
  const stepIds = task.steps.map((s) => s.id);

  it("has unique ids, including sub-steps", () => {
    const all = [...stepIds, ...subSteps.map((s) => s.id)];
    expect(new Set(all).size).toBe(all.length);
  });

  it("only needs steps that exist", () => {
    for (const step of task.steps) for (const id of step.needs) expect(stepIds).toContain(id);
  });

  it("has no loops", () => {
    expect(findCycle(task.steps)).toBeNull();
  });

  it("lists every step after the steps it needs (the starting-point ladder relies on this)", () => {
    task.steps.forEach((step, i) => {
      for (const id of step.needs) expect(stepIds.indexOf(id)).toBeLessThan(i);
    });
  });

  it("rates ease with whole numbers from 0 to 5 and has spoken words", () => {
    for (const s of [...task.steps, ...subSteps]) {
      for (const n of Object.values(s.ease)) expect(Number.isInteger(n) && n >= 0 && n <= 5).toBe(true);
      expect(Object.keys(s.ease).sort()).toEqual(["novel", "physical", "sensory", "vague"]);
      expect(s.label.length).toBeGreaterThan(0);
      expect(s.alt.length).toBeGreaterThan(0);
    }
  });
});

describe("topics", () => {
  const topicIds = topics.map((t) => t.id);

  it("has 15 topics across 3 subjects, 5 each", () => {
    expect(new Set(topicIds).size).toBe(15);
    const subjects = Object.groupBy(topics, (t) => t.subject);
    expect(Object.values(subjects).map((list) => list?.length)).toEqual([5, 5, 5]);
  });

  it("only links to topics that exist", () => {
    for (const t of topics) for (const id of [...t.needs, ...t.related]) expect(topicIds).toContain(id);
  });

  it("has no prerequisite loops", () => {
    expect(findCycle(topics)).toBeNull();
  });

  it("lists related links on both sides", () => {
    for (const t of topics) {
      for (const id of t.related) expect(topics.find((o) => o.id === id)?.related).toContain(t.id);
    }
  });

  it("has a difficulty of 1 to 3 and known formats", () => {
    for (const t of topics) {
      expect([1, 2, 3]).toContain(t.difficulty);
      expect(t.formats.length).toBeGreaterThan(0);
      for (const f of t.formats) expect(FORMATS).toContain(f);
    }
  });
});

describe.each(baselineItems)("baseline item $id", (item) => {
  it("works by sound alone and is reviewed for sight", () => {
    expect(item.modalities).toContain("audio");
    expect(item.sightFree).toBe(true);
    expect(item.prompt.spoken.trim()).not.toBe("");
    for (const o of item.options) expect(o.spoken.trim()).not.toBe("");
  });

  it("says plainly whether it has been reviewed", () => {
    expect(["sample", "reviewed"]).toContain(item.status);
  });

  it("has two or three options and fits that point at one of them", () => {
    expect(item.options.length).toBeGreaterThanOrEqual(2);
    expect(item.options.length).toBeLessThanOrEqual(3);
    for (const i of item.fits) expect(i).toBeLessThan(item.options.length);
  });

  it("has a unique id", () => {
    expect(baselineItems.filter((x) => x.id === item.id)).toHaveLength(1);
  });
});

describe("baseline item bank", () => {
  it.each(baselineDomains)("$name has a question at every difficulty, so the baseline can move either way", ({ id }) => {
    const here = baselineItems.filter((i) => i.domain === id);
    expect(here.map((i) => i.difficulty).sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it("puts every question in a known domain", () => {
    const ids = baselineDomains.map((d) => d.id);
    for (const i of baselineItems) expect(ids).toContain(i.domain);
  });

  it("is all marked sample until a specialist reviews it", () => {
    for (const i of baselineItems) expect(i.status).toBe("sample");
  });

  it("doesn't always put the fitting answer in the same place", () => {
    expect(new Set(baselineItems.map((i) => i.fits[0])).size).toBeGreaterThan(1);
  });
});
