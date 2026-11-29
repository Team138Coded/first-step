import { describe, expect, it } from "vitest";
import { EVEN_WEIGHTS, easeScore } from "@/lib/engine/ease";

const ease = { vague: 1, physical: 2, novel: 0, sensory: 3 };

describe("easeScore", () => {
  it("adds the four ratings when weights are even", () => {
    expect(easeScore(ease)).toBe(6);
    expect(easeScore(ease, EVEN_WEIGHTS)).toBe(6);
  });

  it("is 0 for a step with nothing hard about it", () => {
    expect(easeScore({ vague: 0, physical: 0, novel: 0, sensory: 0 })).toBe(0);
  });

  it("counts sensory demand more for a noise-sensitive person", () => {
    expect(easeScore(ease, { ...EVEN_WEIGHTS, sensory: 2 })).toBe(9);
  });

  it("can ignore a rating entirely", () => {
    expect(easeScore(ease, { ...EVEN_WEIGHTS, physical: 0 })).toBe(4);
  });
});
