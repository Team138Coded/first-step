/** Anything with an id and a list of ids it needs first: task steps, topics. */
type Node = { id: string; needs: readonly string[] };

/** Ready means: not done yet, and everything it needs is done. */
export function findReady<T extends Node>(nodes: readonly T[], done: ReadonlySet<string>): T[] {
  return nodes.filter((node) => !done.has(node.id) && node.needs.every((id) => done.has(id)));
}

/**
 * Look for a loop in the needs (a needs b, b needs a). Steps in a loop can never
 * become ready, so seed data must have none. Returns the loop, e.g. ["a", "b", "a"], or null.
 */
export function findCycle(nodes: readonly Node[]): string[] | null {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const finished = new Set<string>();
  const path: string[] = [];

  function walk(id: string): string[] | null {
    if (finished.has(id)) return null;
    const loopStart = path.indexOf(id);
    if (loopStart !== -1) return [...path.slice(loopStart), id];

    path.push(id);
    for (const need of byId.get(id)?.needs ?? []) {
      const loop = walk(need);
      if (loop) return loop;
    }
    path.pop();
    finished.add(id);
    return null;
  }

  for (const node of nodes) {
    const loop = walk(node.id);
    if (loop) return loop;
  }
  return null;
}
