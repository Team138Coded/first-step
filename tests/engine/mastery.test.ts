import { describe, expect, it } from "vitest";
import { COMFORTABLE, afterGood, afterHard, isComfortable, lessonLevel } from "@/lib/engine/mastery";

describe("mastery", () => {
  it("moves a quarter of the way toward 1 after a good moment", () => {
    expect(afterGood(0)).toBe(0.25);
    expect(afterGood(0.6)).toBeCloseTo(0.7);
  });

  it("drops 15% after a hard moment", () => {
    expect(afterHard(1)).toBeCloseTo(0.85);
    expect(afterHard(0.4)).toBeCloseTo(0.34);
  });

  it("stays between 0 and 1", () => {
    let m = 0;
    for (let i = 0; i < 100; i++) m = afterGood(m);
    expect(m).toBeLessThanOrEqual(1);
    for (let i = 0; i < 100; i++) m = afterHard(m);
    expect(m).toBeGreaterThanOrEqual(0);
    expect(afterHard(0)).toBe(0);
  });

  it("is comfortable from 0.7", () => {
    expect(isComfortable(COMFORTABLE)).toBe(true);
    expect(isComfortable(0.69)).toBe(false);
  });

  it("takes five good moments in a row to become comfortable from scratch", () => {
    let m = 0;
    for (let i = 0; i < 4; i++) m = afterGood(m);
    expect(isComfortable(m)).toBe(false);
    expect(isComfortable(afterGood(m))).toBe(true);
  });

  it("teaches deeper levels as a topic gets familiar", () => {
    expect(lessonLevel(0)).toBe(1);
    expect(lessonLevel(0.3)).toBe(2);
    expect(lessonLevel(0.55)).toBe(3);
    expect(lessonLevel(1)).toBe(3);
  });
});
