/**
 * Task decomposition DAG (ALGORITHMS.md section 1).
 * A node may start only after every node in `needs` is done.
 */
export type DagNode = { id: string; needs: readonly string[] };

export class CycleError extends Error {
  readonly nodes: string[];
  constructor(nodes: string[]) {
    super(`These steps wait on each other in a loop: ${nodes.join(", ")}`);
    this.name = "CycleError";
    this.nodes = nodes;
  }
}

/**
 * Kahn's algorithm. Returns a topological order, or throws CycleError naming the nodes
 * left over (every node on or behind a cycle). Unknown ids in `needs` also throw.
 * O(V + E) time and space.
 */
export function validate(nodes: readonly DagNode[]): string[] {
  const ids = new Set(nodes.map((n) => n.id));
  if (ids.size !== nodes.length) throw new Error("Two steps share an id");
  const indeg = new Map<string, number>();
  const out = new Map<string, string[]>();
  for (const n of nodes) {
    indeg.set(n.id, n.needs.length);
    for (const p of n.needs) {
      if (!ids.has(p)) throw new Error(`Step ${n.id} waits on unknown step ${p}`);
      (out.get(p) ?? out.set(p, []).get(p)!).push(n.id);
    }
  }
  const queue = nodes.filter((n) => n.needs.length === 0).map((n) => n.id);
  const order: string[] = [];
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i];
    order.push(id);
    for (const next of out.get(id) ?? []) {
      const d = indeg.get(next)! - 1;
      indeg.set(next, d);
      if (d === 0) queue.push(next);
    }
  }
  if (order.length !== nodes.length) throw new CycleError(nodes.filter((n) => indeg.get(n.id)! > 0).map((n) => n.id));
  return order;
}

/**
 * The frontier: steps not done whose prerequisites are all done. Built in O(V + E);
 * each completion costs O(out-degree), as it only touches the finished node's successors.
 */
export class Frontier {
  private readonly indeg = new Map<string, number>();
  private readonly out = new Map<string, string[]>();
  private readonly ready = new Set<string>();
  private readonly done = new Set<string>();

  constructor(nodes: readonly DagNode[], done: Iterable<string> = []) {
    for (const n of nodes) {
      this.indeg.set(n.id, n.needs.length);
      for (const p of n.needs) (this.out.get(p) ?? this.out.set(p, []).get(p)!).push(n.id);
    }
    for (const n of nodes) if (n.needs.length === 0) this.ready.add(n.id);
    for (const id of done) if (this.indeg.has(id)) this.complete(id);
  }

  /** Ready ids, in no particular order. */
  available(): string[] {
    return [...this.ready];
  }

  isDone(id: string): boolean {
    return this.done.has(id);
  }

  /** Mark a step done. Returns the steps that became ready because of it. */
  complete(id: string): string[] {
    if (this.done.has(id)) return [];
    this.done.add(id);
    this.ready.delete(id);
    const opened: string[] = [];
    for (const next of this.out.get(id) ?? []) {
      const d = this.indeg.get(next)! - 1;
      this.indeg.set(next, d);
      if (d === 0 && !this.done.has(next)) {
        this.ready.add(next);
        opened.push(next);
      }
    }
    return opened;
  }
}

/** Every node that must be done before `id`, transitively. O(V + E). */
export function ancestors(nodes: readonly DagNode[], id: string): Set<string> {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const seen = new Set<string>();
  const stack = [...(byId.get(id)?.needs ?? [])];
  while (stack.length) {
    const p = stack.pop()!;
    if (seen.has(p)) continue;
    seen.add(p);
    stack.push(...(byId.get(p)?.needs ?? []));
  }
  return seen;
}

/**
 * Replace node `id` with a finer sub-DAG (ALGORITHMS.md section 4, rewiring rule):
 * predecessors of `id` feed the sub-DAG's sources, and successors of `id` wait on its sinks.
 * `sub` lists the new nodes with needs among themselves only. Never mutates the input.
 * The rewiring touches only |sub| + the edges at `id`; copying the list and re-checking for
 * cycles makes the call O(V + E) overall. Throws if the result has a cycle.
 */
export function split<T extends DagNode>(nodes: readonly T[], id: string, sub: readonly T[]): T[] {
  const target = nodes.find((n) => n.id === id);
  if (!target) throw new Error(`No step ${id} to split`);
  if (sub.length === 0) throw new Error(`Step ${id} needs at least one smaller step`);
  const subIds = new Set(sub.map((n) => n.id));
  const needed = new Set(sub.flatMap((n) => n.needs));
  const sources = sub.filter((n) => n.needs.length === 0);
  const sinks = sub.filter((n) => !needed.has(n.id)).map((n) => n.id);
  for (const n of sub) for (const p of n.needs) if (!subIds.has(p)) throw new Error(`Smaller step ${n.id} waits outside its group`);

  const result: T[] = [];
  for (const n of nodes) {
    if (n.id === id) {
      for (const s of sub) result.push(sources.includes(s) ? { ...s, needs: [...target.needs] } : s);
    } else if (n.needs.includes(id)) {
      result.push({ ...n, needs: n.needs.flatMap((p) => (p === id ? sinks : [p])) });
    } else {
      result.push(n);
    }
  }
  validate(result);
  return result;
}
