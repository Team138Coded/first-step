import { describe, expect, it } from "vitest";
import { FRESH_DECAY, genericSplit, onFailedStart, onSuccess, shouldMerge, shouldSplit } from "@/core/decay.ts";
import { FRESH_MVT, mvtFail, mvtOpen, mvtSuccess } from "@/core/mvt.ts";

const DAY = 86_400_000;

describe("decayed re-decomposition score", () => {
  it("two quick failed starts reach the split threshold", () => {
    let s = onFailedStart(FRESH_DECAY, 0);
    expect(shouldSplit(s)).toBe(false);
    s = onFailedStart(s, 1000);
    expect(shouldSplit(s)).toBe(true);
  });
  it("old failures fade: two failures a week apart do not split", () => {
    const s = onFailedStart(onFailedStart(FRESH_DECAY, 0), 7 * DAY);
    expect(shouldSplit(s)).toBe(false);
  });
  it("merges only after three wins in a row and a low score (hysteresis)", () => {
    let s = onFailedStart(onFailedStart(FRESH_DECAY, 0), 0); // D = 2
    s = onSuccess(s, 1);
    s = onSuccess(s, 2);
    expect(shouldMerge(s)).toBe(false); // D = 0.5, two wins
    s = onSuccess(s, 3);
    expect(shouldMerge(s)).toBe(true); // D = 0.25, three wins
    expect(shouldMerge(onFailedStart(s, 4))).toBe(false); // a failure resets the run
  });
  it("the generic split is a chain ending in the original step", () => {
    const g = genericSplit("t");
    expect(g.map((n) => n.id)).toEqual(["t~0", "t~1", "t~2", "t~3"]);
    expect(g[3].needs).toEqual(["t~2"]);
    expect(g[3].original).toBe(true);
  });
});

describe("MVT ladder", () => {
  it("moves in after three successes on three different days", () => {
    let s = mvtSuccess(FRESH_MVT, "2026-01-01", 4);
    s = mvtSuccess(s, "2026-01-01", 4); // same day: does not count
    s = mvtSuccess(s, "2026-01-02", 4);
    expect(s.level).toBe(1);
    s = mvtSuccess(s, "2026-01-03", 4);
    expect(s.level).toBe(2);
    expect(s.sigma).toBe(0);
  });
  it("never goes past the ladder or below level 1", () => {
    let s = { ...FRESH_MVT, level: 2 };
    for (const d of ["2026-01-01", "2026-01-02", "2026-01-03"]) s = mvtSuccess(s, d, 2);
    expect(s.level).toBe(2);
    for (let i = 0; i < 9; i++) s = mvtFail(s, "2026-01-04", 2);
    expect(s.level).toBe(1);
  });
  it("three failed starts in a row move the entry back one level, kindly", () => {
    let s = { ...FRESH_MVT, level: 3 };
    s = mvtFail(mvtFail(s, "d", 4), "d", 4);
    expect(s.level).toBe(3);
    s = mvtFail(s, "d", 4);
    expect(s.level).toBe(2);
    expect(s.fails).toBe(0);
  });
  it("a quiet spell longer than three days moves back once, not every day", () => {
    const s = { ...FRESH_MVT, level: 3, lastSuccess: "2026-01-01" };
    const a = mvtOpen(s, "2026-01-04", 4);
    expect(a.level).toBe(3); // exactly W days
    const b = mvtOpen(s, "2026-01-05", 4);
    expect(b.level).toBe(2);
    expect(mvtOpen(b, "2026-01-05", 4).level).toBe(2);
    expect(mvtOpen(b, "2026-01-06", 4).level).toBe(2);
  });
});

describe("split slack", () => {
  it("two failures 11 hours apart split; 13 hours apart do not", () => {
    const H = 3_600_000;
    expect(shouldSplit(onFailedStart(onFailedStart(FRESH_DECAY, 0), 11 * H))).toBe(true);
    expect(shouldSplit(onFailedStart(onFailedStart(FRESH_DECAY, 0), 13 * H))).toBe(false);
  });
});
