import { describe, expect, it } from "vitest";
import { ancestors, CycleError, Frontier, split, validate } from "@/core/dag.ts";
import { prng, randomDag } from "./prng";

const chain = [
  { id: "a", needs: [] },
  { id: "b", needs: ["a"] },
  { id: "c", needs: ["a"] },
  { id: "d", needs: ["b", "c"] },
];

describe("validate (Kahn)", () => {
  it("returns a topological order", () => {
    expect(validate(chain)).toEqual(["a", "b", "c", "d"]);
  });
  it("names the steps caught in a cycle", () => {
    const bad = [{ id: "x", needs: ["y"] }, { id: "y", needs: ["x"] }, { id: "z", needs: [] }];
    expect(() => validate(bad)).toThrow(CycleError);
    try {
      validate(bad);
    } catch (e) {
      expect((e as CycleError).nodes).toEqual(["x", "y"]);
    }
  });
  it("rejects unknown and duplicate ids", () => {
    expect(() => validate([{ id: "a", needs: ["nope"] }])).toThrow(/unknown/);
    expect(() => validate([{ id: "a", needs: [] }, { id: "a", needs: [] }])).toThrow(/share/);
  });
  it("property: every node comes after all it needs (200 random DAGs)", () => {
    const rand = prng(7);
    for (let t = 0; t < 200; t++) {
      const nodes = randomDag(1 + Math.floor(rand() * 40), rand);
      const pos = new Map(validate(nodes).map((id, i) => [id, i]));
      for (const n of nodes) for (const p of n.needs) expect(pos.get(p)!).toBeLessThan(pos.get(n.id)!);
    }
  });
});

describe("Frontier", () => {
  it("opens a step only when all it needs are done", () => {
    const f = new Frontier(chain);
    expect(f.available()).toEqual(["a"]);
    expect(f.complete("a").sort()).toEqual(["b", "c"]);
    expect(f.complete("b")).toEqual([]);
    expect(f.complete("c")).toEqual(["d"]);
    expect(f.complete("c")).toEqual([]); // twice is harmless
  });
  it("starts from steps already done", () => {
    expect(new Frontier(chain, ["a", "b"]).available()).toEqual(["c"]);
  });
  it("property: incremental frontier equals the naive ready set (100 runs)", () => {
    const rand = prng(11);
    for (let t = 0; t < 100; t++) {
      const nodes = randomDag(30, rand);
      const f = new Frontier(nodes);
      const done = new Set<string>();
      while (f.available().length) {
        const naive = nodes.filter((n) => !done.has(n.id) && n.needs.every((p) => done.has(p))).map((n) => n.id).sort();
        expect(f.available().sort()).toEqual(naive);
        const pick = f.available()[Math.floor(rand() * f.available().length)];
        done.add(pick);
        f.complete(pick);
      }
      expect(done.size).toBe(nodes.length);
    }
  });
});

describe("ancestors", () => {
  it("collects everything before a step", () => {
    expect([...ancestors(chain, "d")].sort()).toEqual(["a", "b", "c"]);
    expect(ancestors(chain, "a").size).toBe(0);
  });
});

describe("split", () => {
  const sub = [
    { id: "b1", needs: [] },
    { id: "b2", needs: ["b1"] },
  ];
  it("rewires predecessors to sources and successors to sinks", () => {
    const out = split(chain, "b", sub);
    expect(out.find((n) => n.id === "b1")!.needs).toEqual(["a"]);
    expect(out.find((n) => n.id === "d")!.needs).toEqual(["b2", "c"]);
    expect(out.some((n) => n.id === "b")).toBe(false);
  });
  it("never changes the template", () => {
    const before = JSON.stringify(chain);
    split(chain, "b", sub);
    expect(JSON.stringify(chain)).toBe(before);
  });
  it("rejects a sub-step that waits outside its group", () => {
    expect(() => split(chain, "b", [{ id: "b1", needs: ["c"] }])).toThrow(/outside/);
  });
  it("property: splitting keeps the order of everything else (100 runs)", () => {
    const rand = prng(3);
    for (let t = 0; t < 100; t++) {
      const nodes = randomDag(20, rand);
      const target = nodes[Math.floor(rand() * nodes.length)].id;
      const out = split(nodes, target, [{ id: "s0", needs: [] }, { id: "s1", needs: ["s0"] }]);
      const pos = new Map(validate(out).map((id, i) => [id, i]));
      for (const n of nodes) if (n.id !== target) for (const p of n.needs) if (p !== target) expect(pos.get(p)!).toBeLessThan(pos.get(n.id)!);
      for (const n of nodes) if (n.needs.includes(target)) expect(pos.get("s1")!).toBeLessThan(pos.get(n.id)!);
    }
  });
});
