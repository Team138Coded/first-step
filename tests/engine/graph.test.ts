import { describe, expect, it } from "vitest";
import { findCycle, findReady } from "@/lib/engine/graph";

const steps = [
  { id: "kitchen", needs: [] },
  { id: "fridge", needs: ["kitchen"] },
  { id: "bowl", needs: ["kitchen"] },
  { id: "pour", needs: ["fridge", "bowl"] },
];

const ids = (nodes: { id: string }[]) => nodes.map((n) => n.id);

describe("findReady", () => {
  it("starts with only the steps that need nothing", () => {
    expect(ids(findReady(steps, new Set()))).toEqual(["kitchen"]);
  });

  it("opens every step whose needs are all done", () => {
    expect(ids(findReady(steps, new Set(["kitchen"])))).toEqual(["fridge", "bowl"]);
  });

  it("waits until all needs are done, not just some", () => {
    expect(ids(findReady(steps, new Set(["kitchen", "fridge"])))).toEqual(["bowl"]);
  });

  it("returns an empty ready set when everything is done", () => {
    expect(findReady(steps, new Set(ids(steps)))).toEqual([]);
  });

  it("returns an empty ready set for an empty task", () => {
    expect(findReady([], new Set())).toEqual([]);
  });

  it("never marks a step ready if it needs an id that doesn't exist", () => {
    expect(findReady([{ id: "a", needs: ["ghost"] }], new Set())).toEqual([]);
  });
});

describe("findCycle", () => {
  it("finds none in a valid task, even with two paths to the same step", () => {
    expect(findCycle(steps)).toBeNull();
  });

  it("finds a two-step loop", () => {
    const loop = findCycle([
      { id: "a", needs: ["b"] },
      { id: "b", needs: ["a"] },
    ]);
    expect(loop).toEqual(["a", "b", "a"]);
  });

  it("finds a step that needs itself", () => {
    expect(findCycle([{ id: "a", needs: ["a"] }])).toEqual(["a", "a"]);
  });

  it("finds a loop deeper in the graph and leaves out steps before it", () => {
    const loop = findCycle([
      { id: "start", needs: [] },
      { id: "x", needs: ["start", "z"] },
      { id: "y", needs: ["x"] },
      { id: "z", needs: ["y"] },
    ]);
    expect(loop).toEqual(["x", "z", "y", "x"]);
  });

  it("steps in a loop are never ready", () => {
    const cyclic = [
      { id: "a", needs: ["b"] },
      { id: "b", needs: ["a"] },
      { id: "c", needs: [] },
    ];
    expect(ids(findReady(cyclic, new Set(["c"])))).toEqual([]);
  });
});
