/** Seeded PRNG (mulberry32) so property tests are repeatable. */
export function prng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random DAG of n nodes: each node needs up to `k` earlier nodes, so it is acyclic. */
export function randomDag(n: number, rand: () => number, k = 3) {
  return Array.from({ length: n }, (_, i) => {
    const needs = new Set<string>();
    if (i > 0) for (let j = 0; j < Math.floor(rand() * (k + 1)); j++) needs.add(`n${Math.floor(rand() * i)}`);
    return { id: `n${i}`, needs: [...needs] };
  });
}
