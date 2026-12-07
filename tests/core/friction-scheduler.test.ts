import { describe, expect, it } from "vitest";
import { features, friction, NO_MULTIPLIERS, rank } from "@/core/friction.ts";
import { better, bump, decayedValue, hourRate, noteHour, pHat, recentRate, Scheduler, type Candidate } from "@/core/scheduler.ts";
import { prng } from "./prng";

const DAY = 86_400_000;

describe("friction", () => {
  it("maps authored ratings into [0, 1] and novelty falls with practice", () => {
    const f = features({ vague: 5, physical: 10, novel: 0, sensory: 0 }, 0);
    expect(f).toEqual({ amb: 1, phys: 1, nov: 1, sens: 0 });
    expect(features({ vague: 0, physical: 0, novel: 0, sensory: 0 }, 5).nov).toBe(0);
  });
  it("equal weights give the mean, and names the biggest part", () => {
    const r = friction({ amb: 0.2, phys: 0.4, nov: 0.8, sens: 0 });
    expect(r.F).toBeCloseTo(0.35);
    expect(r.dominant).toBe("nov");
  });
  it("a per-user multiplier shifts the weight", () => {
    const f = { amb: 1, phys: 0, nov: 0, sens: 0 };
    expect(friction(f, { ...NO_MULTIPLIERS, amb: 3 }).F).toBeCloseTo(0.5);
  });
  it("property: F stays in [0, 1] for any features and multipliers", () => {
    const rand = prng(5);
    for (let t = 0; t < 500; t++) {
      const f = { amb: rand(), phys: rand(), nov: rand(), sens: rand() };
      const m = { amb: rand() * 4, phys: rand() * 4, nov: rand() * 4, sens: rand() * 4 };
      const { F } = friction(f, m);
      expect(F).toBeGreaterThanOrEqual(0);
      expect(F).toBeLessThanOrEqual(1);
    }
  });
  it("rank breaks ties by level, then id", () => {
    const out = rank([
      { id: "b", F: 0.2, level: 0 },
      { id: "a", F: 0.2, level: 1 },
      { id: "c", F: 0.1, level: 2 },
    ]);
    expect(out.map((x) => x.id)).toEqual(["c", "b", "a"]);
  });
});

describe("scheduler terms", () => {
  it("R is neutral with no history and weights recent outcomes more", () => {
    expect(recentRate([])).toBe(0.5);
    expect(recentRate([false, true])).toBeGreaterThan(recentRate([true, false]));
  });
  it("H stays neutral until a bucket has three tries", () => {
    let b = noteHour({}, 7, true);
    b = noteHour(b, 8, true);
    expect(hourRate(b, 6)).toBe(0.5);
    b = noteHour(b, 6, false);
    expect(hourRate(b, 6)).toBeCloseTo(2 / 3);
  });
  it("K halves every three days", () => {
    const k = bump(undefined, 0);
    expect(decayedValue(k, 3 * DAY)).toBeCloseTo(0.5);
  });
  it("P_hat is clamped to [0, 1]", () => {
    expect(pHat(0, 1, 1, 0)).toBe(1);
    expect(pHat(1, 0, 0, 5)).toBe(0);
    expect(pHat(0.3, 0.5, 0.5, 0)).toBeCloseTo(0.95);
  });
});

describe("Scheduler (lazy max-heap)", () => {
  const c = (key: string, P: number, F = 0.5, taskOrder = 0): Candidate => ({ key, P, F, taskOrder });

  it("pops in priority order with the documented tie-breaks", () => {
    const s = new Scheduler([c("x", 0.5, 0.4), c("y", 0.5, 0.3), c("z", 0.9), c("w", 0.5, 0.3, -1)]);
    expect([s.pop()!.key, s.pop()!.key, s.pop()!.key, s.pop()!.key]).toEqual(["z", "w", "y", "x"]);
    expect(s.pop()).toBeUndefined();
  });
  it("an update replaces the old entry", () => {
    const s = new Scheduler([c("a", 0.9), c("b", 0.5)]);
    s.update(c("a", 0.1));
    expect(s.peek()!.key).toBe("b");
    expect(s.size).toBe(2);
    s.remove("b");
    expect(s.pop()!.P).toBe(0.1);
  });
  it("property: matches a sorted list after random updates and removes", () => {
    const rand = prng(9);
    for (let t = 0; t < 50; t++) {
      const s = new Scheduler();
      const truth = new Map<string, Candidate>();
      for (let i = 0; i < 200; i++) {
        const key = `k${Math.floor(rand() * 30)}`;
        if (rand() < 0.2) {
          s.remove(key);
          truth.delete(key);
        } else {
          const cand = c(key, Math.round(rand() * 10) / 10, Math.round(rand() * 10) / 10, Math.floor(rand() * 3));
          s.update(cand);
          truth.set(key, cand);
        }
      }
      const expected = [...truth.values()].sort((a, b) => (better(a, b) ? -1 : 1)).map((x) => x.key);
      const got: string[] = [];
      for (let x = s.pop(); x; x = s.pop()) got.push(x.key);
      expect(got).toEqual(expected);
    }
  });
});
