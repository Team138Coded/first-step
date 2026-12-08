// Benchmark of src/core on synthetic data. Run: npm run core:bench
// Each row is the median of several runs. "per node" divides by n to show the growth rate:
// flat for O(n), slowly rising for O(n log n).
import { performance } from "node:perf_hooks";
import {
  Frontier, Scheduler, conceptGraph, freshKnowledge, learningPath, nextConcept, schedule, split, validate,
  type Concept, type DagNode,
} from "../src/core/index.ts";

function prng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** n nodes, each needing up to 3 random earlier nodes (so about 1.5n edges, always acyclic). */
function dag(n: number, seed = 1): DagNode[] {
  const r = prng(seed);
  return Array.from({ length: n }, (_, i) => {
    const needs = new Set<string>();
    if (i > 0) for (let j = Math.floor(r() * 4); j > 0; j--) needs.add(`n${Math.floor(r() * i)}`);
    return { id: `n${i}`, needs: [...needs] };
  });
}

function median(fn: () => void, runs = 7): number {
  const times: number[] = [];
  for (let i = 0; i < runs; i++) {
    const t = performance.now();
    fn();
    times.push(performance.now() - t);
  }
  return times.sort((a, b) => a - b)[Math.floor(runs / 2)];
}

const rows: string[] = [];
const row = (op: string, n: number, ms: number) =>
  rows.push(`| ${op} | ${n.toLocaleString("en")} | ${ms.toFixed(2)} | ${((ms * 1000) / n).toFixed(3)} |`);

for (const n of [1e2, 1e3, 1e4, 1e5]) {
  const nodes = dag(n);
  const order = validate(nodes);
  row("Kahn validate", n, median(() => validate(nodes)));
  row("Frontier: build + complete all", n, median(() => {
    const f = new Frontier(nodes);
    for (const id of order) f.complete(id);
  }));
  const mid = nodes[Math.floor(n / 2)].id;
  const sub = [0, 1, 2, 3].map((i) => ({ id: `s${i}`, needs: i ? [`s${i - 1}`] : [] }));
  row("split one node (copy + re-validate)", n, median(() => split(nodes, mid, sub)));
  const r = prng(2);
  const cands = nodes.map((x, i) => ({ key: x.id, P: r(), F: r(), taskOrder: i % 5 }));
  row("Scheduler: n updates + pop all", n, median(() => {
    const s = new Scheduler(cands);
    while (s.pop());
  }));
  row("Scheduler: n re-scores + peek", n, median(() => {
    const s = new Scheduler(cands);
    for (const c of cands) s.update({ ...c, P: 1 - c.P });
    s.peek();
  }));
}

// shortcut: concept graphs precompute transitive closures (O(V(V+E)) memory), so they are
// benchmarked to 10^3 concepts; real courses have tens. Upgrade to bitsets if courses grow.
for (const n of [1e2, 1e3]) {
  const concepts: Concept[] = dag(n, 3).map((x, i) => ({ ...x, difficulty: 1 + (i % 3) }));
  row("Concept graph closure (once per course)", n, median(() => conceptGraph(concepts), 3));
  const g = conceptGraph(concepts);
  const k = freshKnowledge(g);
  row("Diagnostic: pick next concept", n, median(() => nextConcept(g, k)));
  row("Learning path (Kahn + min-heap)", n, median(() => learningPath(g, k)));
}

const H = 60;
for (const n of [2, 4, 8, 12]) {
  const p = {
    checkIns: Array.from({ length: n }, (_, i) => ({ id: `c${i}`, after: i % 3 ? `c${i - 1}` : undefined, notifies: i % 2 ? (["caregiver"] as const) : (["user", "caregiver"] as const) })),
    caregiverFree: [{ start: 8 * H, end: 10 * H }, { start: 17 * H, end: 20 * H }],
    userBusy: [{ start: 18 * H, end: 19 * H }],
  };
  row("CSP week (AC-3 + MRV backtracking)", n, median(() => schedule(p), 3));
}

console.log(`Node ${process.version}, ${new Date().toISOString().slice(0, 10)}\n`);
console.log("| Operation | n | median ms | µs per item |\n|---|---|---|---|");
console.log(rows.join("\n"));
