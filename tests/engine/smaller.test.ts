import { describe, expect, it } from "vitest";
import { makeSmaller, shouldGoSmaller } from "@/lib/engine/smaller";
import type { Step } from "@/lib/engine/types";

const ease = { vague: 1, physical: 1, novel: 0, sensory: 0 };
const standUp = { id: "stand", label: "Stand up", alt: "Get up", ease };
const oneStep = { id: "one", label: "Take one step toward the door", alt: "Take one step", ease };
const walk: Step = { id: "walk", label: "Walk to the kitchen", alt: "Go to the kitchen", ease, needs: [], finer: [standUp, oneStep] };
const fridge: Step = { id: "fridge", label: "Open the fridge", alt: "Pull the fridge door open", ease, needs: ["walk"] };

describe("shouldGoSmaller", () => {
  it("goes smaller when the person asks", () => {
    expect(shouldGoSmaller(0, true)).toBe(true);
  });

  it("goes smaller after the same step is skipped twice", () => {
    expect(shouldGoSmaller(1, false)).toBe(false);
    expect(shouldGoSmaller(2, false)).toBe(true);
    expect(shouldGoSmaller(5, false)).toBe(true);
  });

  it("stays the same otherwise", () => {
    expect(shouldGoSmaller(0, false)).toBe(false);
  });
});

describe("makeSmaller", () => {
  it("replaces a step with its finer sub-steps, in order", () => {
    expect(makeSmaller(walk)).toEqual({ finer: [standUp, oneStep] });
  });

  it("uses the simpler wording when there are no finer sub-steps", () => {
    expect(makeSmaller(fridge)).toEqual({ reword: "Pull the fridge door open" });
  });

  it("uses the simpler wording when finer is an empty list", () => {
    expect(makeSmaller({ ...fridge, finer: [] })).toEqual({ reword: "Pull the fridge door open" });
  });

  it("rewords a sub-step, since sub-steps have no finer pieces", () => {
    expect(makeSmaller(standUp)).toEqual({ reword: "Get up" });
  });
});
