import { CONFIG } from "./config.ts";

/**
 * Caregiver check-in scheduling as a CSP (ALGORITHMS.md section 6).
 * Time is minutes from the start of day 0 of the horizon; one slot is 15 minutes.
 */
export type Window = { start: number; end: number }; // minutes after midnight, end exclusive
export type Person = "user" | "caregiver";

export type CheckIn = {
  id: string;
  day?: number; // fixed day index in the horizon, or any day when absent
  notBefore?: number; // minute of the horizon; a follow-up waits for its task window
  after?: string; // must come later than this check-in
  notifies: readonly Person[];
};

export type Problem = {
  checkIns: readonly CheckIn[];
  caregiverFree: readonly Window[]; // each day
  userBusy: readonly Window[]; // each day: sleep, meals, school or work
  horizonDays?: number;
  slotMinutes?: number;
  minGapMinutes?: number;
  maxPerDay?: Record<Person, number>;
  hourRate?: (hour: number) => number; // soft: prefer hours when the person tends to start things
};

export type Blocker = "availability" | "gap" | "perDay" | "order";
export type Solution = { ok: true; times: Record<string, number> } | { ok: false; blocking: Blocker };

const inside = (m: number, ws: readonly Window[]) => ws.some((w) => m >= w.start && m < w.end);

type Opts = Required<Omit<Problem, "hourRate" | "checkIns">> & Pick<Problem, "hourRate">;

function withDefaults(p: Problem): Opts {
  const C = CONFIG.csp;
  return {
    caregiverFree: p.caregiverFree,
    userBusy: p.userBusy,
    horizonDays: p.horizonDays ?? C.horizonDays,
    slotMinutes: p.slotMinutes ?? C.slotMinutes,
    minGapMinutes: p.minGapMinutes ?? C.minGapMinutes,
    maxPerDay: p.maxPerDay ?? C.maxPerDay,
    hourRate: p.hourRate,
  };
}

/** Unary constraints: availability, fixed day, notBefore. */
function domainOf(c: CheckIn, o: Opts, ignore: Set<Blocker>): number[] {
  const out: number[] = [];
  for (let d = 0; d < o.horizonDays; d++) {
    if (c.day !== undefined && c.day !== d) continue;
    for (let m = 0; m < 1440; m += o.slotMinutes) {
      const t = d * 1440 + m;
      if (!ignore.has("availability") && (!inside(m, o.caregiverFree) || inside(m, o.userBusy))) continue;
      if (!ignore.has("order") && c.notBefore !== undefined && t < c.notBefore) continue;
      out.push(t);
    }
  }
  return out;
}

const share = (a: CheckIn, b: CheckIn) => a.notifies.some((p) => b.notifies.includes(p));

/** Binary constraint between two check-ins at times x and y. */
function compatible(a: CheckIn, x: number, b: CheckIn, y: number, o: Opts, ignore: Set<Blocker>): boolean {
  if (!ignore.has("gap") && share(a, b) && Math.abs(x - y) < o.minGapMinutes) return false;
  if (!ignore.has("order") && a.after === b.id && x <= y) return false;
  if (!ignore.has("order") && b.after === a.id && y <= x) return false;
  return x !== y || ignore.has("gap");
}

/** AC-3: remove values with no support in a neighbour's domain. False if a domain empties. */
function ac3(cs: readonly CheckIn[], dom: number[][], o: Opts, ignore: Set<Blocker>): boolean {
  const queue: [number, number][] = [];
  for (let i = 0; i < cs.length; i++) for (let j = 0; j < cs.length; j++) if (i !== j) queue.push([i, j]);
  while (queue.length) {
    const [i, j] = queue.shift()!;
    const kept = dom[i].filter((x) => dom[j].some((y) => compatible(cs[i], x, cs[j], y, o, ignore)));
    if (kept.length === dom[i].length) continue;
    dom[i] = kept;
    if (kept.length === 0) return false;
    for (let k = 0; k < cs.length; k++) if (k !== i && k !== j) queue.push([k, i]);
  }
  return true;
}

/** Soft score for value ordering: good hour, and far from check-ins already placed. */
function softScore(t: number, placed: number[], o: Opts): number {
  const hour = Math.floor((t % 1440) / 60);
  const h = o.hourRate ? o.hourRate(hour) : 0.5;
  const nearest = placed.length ? Math.min(...placed.map((p) => Math.abs(p - t))) : 1440 * o.horizonDays;
  return h + Math.min(1, nearest / 1440);
}

function solve(cs: readonly CheckIn[], o: Opts, ignore: Set<Blocker>, useSoft: boolean): Record<string, number> | null {
  const dom = cs.map((c) => domainOf(c, o, ignore));
  if (dom.some((d) => d.length === 0) || !ac3(cs, dom, o, ignore)) return null;
  const assigned = new Array<number | undefined>(cs.length);
  const perDay = (t: number, who: Person) =>
    assigned.filter((x, i) => x !== undefined && Math.floor(x / 1440) === Math.floor(t / 1440) && cs[i].notifies.includes(who)).length;

  const fits = (i: number, t: number) =>
    (ignore.has("perDay") || cs[i].notifies.every((who) => perDay(t, who) < o.maxPerDay[who])) &&
    assigned.every((y, j) => y === undefined || compatible(cs[i], t, cs[j], y, o, ignore));

  const go = (domains: number[][]): boolean => {
    // MRV: the unassigned check-in with the fewest values left.
    let pick = -1;
    for (let i = 0; i < cs.length; i++) if (assigned[i] === undefined && (pick < 0 || domains[i].length < domains[pick].length)) pick = i;
    if (pick < 0) return true;
    const placed = assigned.filter((x): x is number => x !== undefined);
    const values = useSoft ? [...domains[pick]].sort((a, b) => softScore(b, placed, o) - softScore(a, placed, o) || a - b) : domains[pick];
    for (const t of values) {
      if (!fits(pick, t)) continue;
      assigned[pick] = t;
      // Forward checking: prune the others; give up on this value if any domain empties.
      const next = domains.map((d, j) => (j === pick || assigned[j] !== undefined ? d : d.filter((y) => fits(j, y))));
      if (next.every((d, j) => assigned[j] !== undefined || d.length > 0) && go(next)) return true;
      assigned[pick] = undefined;
    }
    return false;
  };

  return go(dom) ? Object.fromEntries(cs.map((c, i) => [c.id, assigned[i]!])) : null;
}

/**
 * Solve with every hard constraint. Soft preferences only order the values, so dropping
 * them first means solving without them. If still infeasible, report the first family of
 * hard constraints whose removal makes it solvable. Worst case exponential in the number
 * of check-ins; small in practice (a handful per week).
 */
export function schedule(p: Problem): Solution {
  const o = withDefaults(p);
  const none = new Set<Blocker>();
  const times = solve(p.checkIns, o, none, true) ?? solve(p.checkIns, o, none, false);
  if (times) return { ok: true, times };
  // Narrowest family first: availability relaxes the most, so it is tried last.
  for (const b of ["order", "perDay", "gap", "availability"] as const) {
    if (solve(p.checkIns, o, new Set([b]), false)) return { ok: false, blocking: b };
  }
  return { ok: false, blocking: "availability" };
}

/** The blocking hard constraint in plain words: what stops it, and what would help. */
export function whyNoSchedule(blocking: Blocker): string {
  switch (blocking) {
    case "availability":
      return "No time suits you both: the helper's free time all falls in a busy part of the day. A longer free time would help.";
    case "gap":
      return "The check-ins can't be spread far enough apart in the free time. A shorter gap or fewer check-ins would help.";
    case "perDay":
      return "That is more check-ins than one day allows. Spreading them over more days would help.";
    case "order":
      return "A follow-up has no time left after its task this week. An earlier task window would help.";
  }
}

/** Check a schedule against every hard constraint. Used by the tests and the CLI. */
export function satisfiesHard(p: Problem, times: Record<string, number>): boolean {
  const o = withDefaults(p);
  const cs = p.checkIns;
  const none = new Set<Blocker>();
  for (const c of cs) {
    const t = times[c.id];
    if (t === undefined || !domainOf(c, o, none).includes(t)) return false;
  }
  for (let i = 0; i < cs.length; i++)
    for (let j = i + 1; j < cs.length; j++) if (!compatible(cs[i], times[cs[i].id], cs[j], times[cs[j].id], o, none)) return false;
  for (const who of ["user", "caregiver"] as const) {
    const days = new Map<number, number>();
    for (const c of cs) if (c.notifies.includes(who)) days.set(Math.floor(times[c.id] / 1440), (days.get(Math.floor(times[c.id] / 1440)) ?? 0) + 1);
    if ([...days.values()].some((n) => n > o.maxPerDay[who])) return false;
  }
  return true;
}
