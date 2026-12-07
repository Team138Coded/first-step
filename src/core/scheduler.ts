import { CONFIG } from "./config.ts";

const S = CONFIG.scheduler;
const DAY_MS = 86_400_000;

/**
 * R: recent success rate for a task type. `outcomes` is oldest first; the i-th most
 * recent of the last n gets weight rDecay^i. Neutral when there is no history. O(n).
 */
export function recentRate(outcomes: readonly boolean[]): number {
  const last = outcomes.slice(-S.n).reverse();
  if (last.length === 0) return S.neutral;
  let num = 0;
  let den = 0;
  last.forEach((ok, i) => {
    const w = S.rDecay ** i;
    num += w * (ok ? 1 : 0);
    den += w;
  });
  return num / den;
}

export type HourBuckets = Record<string, { tries: number; starts: number }>;

/** The 3-hour bucket of a local hour (0..23): 0..7. */
export const bucketOf = (hour: number) => Math.floor((((hour % 24) + 24) % 24) / S.bucketHours);

/** H: start-success rate in this hour's bucket. Neutral until the bucket has enough tries. O(1). */
export function hourRate(buckets: HourBuckets, hour: number): number {
  const b = buckets[bucketOf(hour)];
  return !b || b.tries < S.hMinAttempts ? S.neutral : b.starts / b.tries;
}

/** Record one attempt in its hour bucket. Never mutates the input. */
export function noteHour(buckets: HourBuckets, hour: number, started: boolean): HourBuckets {
  const key = bucketOf(hour);
  const b = buckets[key] ?? { tries: 0, starts: 0 };
  return { ...buckets, [key]: { tries: b.tries + 1, starts: b.starts + (started ? 1 : 0) } };
}

/** A count that halves every half-life (same 3 days as the decay score). */
export type Decayed = { v: number; at: number };
export const decayedValue = (d: Decayed | undefined, now: number) =>
  d ? d.v * Math.exp((-Math.LN2 * Math.max(0, now - d.at)) / (CONFIG.decay.halfLifeDays * DAY_MS)) : 0;
/** K: add one skip or "not now" to the decayed count. */
export const bump = (d: Decayed | undefined, now: number): Decayed => ({ v: decayedValue(d, now) + 1, at: now });

/** P_hat = clamp((1 - F) + alpha R + beta H - gamma K, 0, 1) (ALGORITHMS.md section 3). O(1). */
export function pHat(F: number, R: number, H: number, K: number): number {
  return Math.min(1, Math.max(0, 1 - F + S.alpha * R + S.beta * H - S.gamma * K));
}

export type Candidate = {
  key: string; // unique: task id + step id
  P: number;
  F: number;
  taskOrder: number; // lower = older task
};

/** Higher P, then lower F, then older task, then key. A total order, so the pick is deterministic. */
export function better(a: Candidate, b: Candidate): boolean {
  if (a.P !== b.P) return a.P > b.P;
  if (a.F !== b.F) return a.F < b.F;
  if (a.taskOrder !== b.taskOrder) return a.taskOrder < b.taskOrder;
  return a.key < b.key;
}

/**
 * Max-heap of candidates with lazy updates: `update` pushes a fresh entry and marks the
 * old one stale; stale entries are dropped when they reach the top.
 * push/update/remove O(log N) amortised, peek amortised O(1), build from N items O(N log N).
 */
export class Scheduler {
  private heap: { c: Candidate; version: number }[] = [];
  private live = new Map<string, number>(); // key -> current version
  private nextVersion = 0;

  constructor(items: readonly Candidate[] = []) {
    for (const c of items) this.update(c);
  }

  get size(): number {
    return this.live.size;
  }

  update(c: Candidate): void {
    const version = this.nextVersion++;
    this.live.set(c.key, version);
    this.heap.push({ c, version });
    this.up(this.heap.length - 1);
  }

  remove(key: string): void {
    this.live.delete(key);
  }

  peek(): Candidate | undefined {
    while (this.heap.length && this.live.get(this.heap[0].c.key) !== this.heap[0].version) this.popTop();
    return this.heap[0]?.c;
  }

  pop(): Candidate | undefined {
    const top = this.peek();
    if (top) {
      this.live.delete(top.key);
      this.popTop();
    }
    return top;
  }

  private popTop(): void {
    const last = this.heap.pop()!;
    if (this.heap.length) {
      this.heap[0] = last;
      this.down(0);
    }
  }

  private up(i: number): void {
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!better(this.heap[i].c, this.heap[p].c)) return;
      [this.heap[i], this.heap[p]] = [this.heap[p], this.heap[i]];
      i = p;
    }
  }

  private down(i: number): void {
    for (;;) {
      const l = 2 * i + 1;
      const r = l + 1;
      let top = i;
      if (l < this.heap.length && better(this.heap[l].c, this.heap[top].c)) top = l;
      if (r < this.heap.length && better(this.heap[r].c, this.heap[top].c)) top = r;
      if (top === i) return;
      [this.heap[i], this.heap[top]] = [this.heap[top], this.heap[i]];
      i = top;
    }
  }
}
