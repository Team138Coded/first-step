import { CONFIG } from "./config.ts";
import { validate, type DagNode } from "./dag.ts";

/** Learning module (ALGORITHMS.md section 7). A concept needs its prerequisites first. */
export type Concept = DagNode & { difficulty: number };
export type Knowledge = "known" | "unknown" | "unresolved";
export type KnowledgeState = Record<string, Knowledge>;

/** Precomputed transitive ancestors and descendants. O(V (V + E)) once per course. */
export type ConceptGraph = { concepts: readonly Concept[]; anc: Map<string, Set<string>>; desc: Map<string, Set<string>> };

export function conceptGraph(concepts: readonly Concept[]): ConceptGraph {
  const order = validate(concepts);
  const byId = new Map(concepts.map((c) => [c.id, c]));
  const anc = new Map<string, Set<string>>();
  for (const id of order) {
    const s = new Set<string>();
    for (const p of byId.get(id)!.needs) {
      s.add(p);
      for (const a of anc.get(p)!) s.add(a);
    }
    anc.set(id, s);
  }
  const desc = new Map<string, Set<string>>(concepts.map((c) => [c.id, new Set()]));
  for (const [id, as] of anc) for (const a of as) desc.get(a)!.add(id);
  return { concepts, anc, desc };
}

export const freshKnowledge = (g: ConceptGraph): KnowledgeState =>
  Object.fromEntries(g.concepts.map((c) => [c.id, "unresolved" as Knowledge]));

/**
 * The next concept to ask about: the unresolved one whose unresolved ancestors and
 * descendants are closest to an even split (it settles the most either way), preferring
 * more of both, then the lower id. O(V) per question with the precomputed sets.
 */
export function nextConcept(g: ConceptGraph, k: KnowledgeState): string | undefined {
  let best: { id: string; imbalance: number; reach: number } | undefined;
  for (const c of g.concepts) {
    if (k[c.id] !== "unresolved") continue;
    const a = [...g.anc.get(c.id)!].filter((x) => k[x] === "unresolved").length;
    const d = [...g.desc.get(c.id)!].filter((x) => k[x] === "unresolved").length;
    const cand = { id: c.id, imbalance: Math.abs(a - d), reach: a + d };
    if (!best || cand.imbalance < best.imbalance || (cand.imbalance === best.imbalance && (cand.reach > best.reach || (cand.reach === best.reach && cand.id < best.id))))
      best = cand;
  }
  return best?.id;
}

/**
 * Infer from the answers to one concept's items. Two that agree settle it:
 * both fit -> the concept and its prerequisites are known (assumption: knowing a concept
 * implies knowing what it builds on); both miss -> the concept and what builds on it are unknown.
 * Split answers need a third item; if that is still split it stays unresolved.
 * Returns "ask" when another item is needed.
 */
export function infer(g: ConceptGraph, k: KnowledgeState, id: string, answers: readonly boolean[]): KnowledgeState | "ask" {
  const fits = answers.filter(Boolean).length;
  const misses = answers.length - fits;
  if (answers.length < 2 || (answers.length === 2 && fits === 1)) return "ask";
  const next = { ...k };
  if (fits >= 2 && fits > misses) {
    next[id] = "known";
    for (const a of g.anc.get(id)!) next[a] = "known";
  } else if (misses >= 2 && misses > fits) {
    next[id] = "unknown";
    for (const d of g.desc.get(id)!) if (next[d] !== "known") next[d] = "unknown";
  }
  return next;
}

/** The diagnostic stops when nothing is unresolved or the item budget is spent. */
export const diagnosticDone = (k: KnowledgeState, itemsAsked: number) =>
  itemsAsked >= CONFIG.learning.budget || !Object.values(k).includes("unresolved");

/** Outer fringe: not known, with every prerequisite known. Taught next. O(V + E). */
export function fringe(g: ConceptGraph, k: KnowledgeState): string[] {
  return g.concepts.filter((c) => k[c.id] !== "known" && c.needs.every((p) => k[p] === "known")).map((c) => c.id);
}

/**
 * The learning path: every concept not yet known, in topological order, easiest first
 * among those ready (Kahn's algorithm with a min-heap keyed by difficulty, then id).
 * O((V + E) log V).
 */
export function learningPath(g: ConceptGraph, k: KnowledgeState): string[] {
  const todo = g.concepts.filter((c) => k[c.id] !== "known");
  const ids = new Set(todo.map((c) => c.id));
  const indeg = new Map(todo.map((c) => [c.id, c.needs.filter((p) => ids.has(p)).length]));
  const diff = new Map(todo.map((c) => [c.id, c.difficulty]));
  const succ = new Map(todo.map((c) => [c.id, [] as string[]])); // direct successors still to learn
  for (const c of todo) for (const p of c.needs) succ.get(p)?.push(c.id);
  const heap = new MinHeap<string>((a, b) => diff.get(a)! - diff.get(b)! || (a < b ? -1 : a > b ? 1 : 0));
  for (const c of todo) if (indeg.get(c.id) === 0) heap.push(c.id);
  const out: string[] = [];
  while (heap.size) {
    const id = heap.pop()!;
    out.push(id);
    for (const d of succ.get(id)!) {
      const n = indeg.get(d)! - 1;
      indeg.set(d, n);
      if (n === 0) heap.push(d);
    }
  }
  return out;
}

class MinHeap<T> {
  private a: T[] = [];
  private readonly cmp: (x: T, y: T) => number;
  constructor(cmp: (x: T, y: T) => number) {
    this.cmp = cmp;
  }
  get size() {
    return this.a.length;
  }
  push(x: T) {
    const a = this.a;
    a.push(x);
    for (let i = a.length - 1; i > 0; ) {
      const p = (i - 1) >> 1;
      if (this.cmp(a[i], a[p]) >= 0) break;
      [a[i], a[p]] = [a[p], a[i]];
      i = p;
    }
  }
  pop(): T | undefined {
    const a = this.a;
    const top = a[0];
    const last = a.pop();
    if (a.length && last !== undefined) {
      a[0] = last;
      for (let i = 0; ; ) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && this.cmp(a[l], a[m]) < 0) m = l;
        if (r < a.length && this.cmp(a[r], a[m]) < 0) m = r;
        if (m === i) break;
        [a[i], a[m]] = [a[m], a[i]];
        i = m;
      }
    }
    return top;
  }
}
