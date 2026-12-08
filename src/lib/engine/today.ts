import { CONFIG } from "@/core/config.ts";
import { Frontier } from "@/core/dag.ts";
import { FRESH_DECAY, onFailedStart, onSuccess, shouldMerge, shouldSplit, type DecayState } from "@/core/decay.ts";
import { whyThisStep } from "@/core/explain.ts";
import { features, friction, type Multipliers } from "@/core/friction.ts";
import { FRESH_MVT, mvtFail, mvtOpen, mvtSuccess, type MvtState } from "@/core/mvt.ts";
import { bump, decayedValue, hourRate, noteHour, pHat, recentRate, Scheduler, type Candidate, type Decayed, type HourBuckets } from "@/core/scheduler.ts";
import { entryNode, ladderOf, personalNodes, startingDone, templateId } from "@/core/tasks.ts";
import { EVEN_WEIGHTS } from "./ease";
import type { EaseWeights, Task } from "./types";

/*
 * The Today flow as one pure reducer: what the person is looking at, and what each
 * of the four answers ("I did it", "Make it smaller", "Say it again", "Not now") does.
 * Every choice comes from src/core (ALGORITHMS.md 1-5); this file only puts them in order.
 */

/** The one step on screen: a node of this person's version of the task. */
export type Current = { taskId: string; stepId: string; reworded?: boolean; why?: string };

export type TodayState = {
  version: 2;
  day: string; // ISO date, local time
  current?: Current;
  finished?: string; // task id just finished; shows its quiet done line
  done: Record<string, string[]>; // per task, nodes done today (including the starting point)
  finishedToday: string[];
  lastStarted: Record<string, string>; // per task, last day a step was done
  history?: Record<string, string[]>; // per task, the recent days a step was done (for the caregiver view)
  // Kept across days, all per person:
  mvt: Record<string, MvtState>; // per task: the entry point on its ladder
  splits: Record<string, string[]>; // per task: template steps shown as smaller steps
  decay: Record<string, DecayState>; // per "task/templateStep": the decayed failure score D
  skips: Record<string, Decayed>; // per "task/node": K, recent skips
  outcomes: Record<string, boolean[]>; // per task: recent starts (true) and skips (false), for R
  hours: HourBuckets; // H: starts by 3-hour bucket
  practice: Record<string, number>; // per "task/node": times done, for novelty
};

/** The clock, passed in so the reducer stays pure. Defaults to noon of `today` (tests, demo). */
export type Clock = { now: number; hour: number };
const noon = (today: string): Clock => ({ now: Date.parse(today) + 12 * 3_600_000, hour: 12 });

/** How many recent active days to keep per task: enough for "most days this week". */
export const HISTORY_DAYS = 14;

export type TodayAction = "done" | "smaller" | "again" | "notNow" | "start";

export function freshDay(day: string): TodayState {
  return {
    version: 2,
    day,
    done: {},
    finishedToday: [],
    lastStarted: {},
    mvt: {},
    splits: {},
    decay: {},
    skips: {},
    outcomes: {},
    hours: {},
    practice: {},
  };
}

/** A version 1 save keeps its history and recent starts; the rest starts fresh. */
export type TodayStateV1 = { version: 1; day: string; lastStarted: Record<string, string>; history?: Record<string, string[]> };
const fromV1 = (v: TodayStateV1): TodayState => ({ ...freshDay(v.day), lastStarted: v.lastStarted, history: v.history });

/**
 * Call when Today opens. A new day starts clean (progress and finished tasks reset; the
 * person's ladder, splits and history carry over), and steps that have gone well for a
 * while merge back. A step that no longer exists is dropped. Then pick a first step.
 */
export function openToday(
  saved: TodayState | TodayStateV1 | undefined,
  tasks: readonly Task[],
  today: string,
  weights: EaseWeights = EVEN_WEIGHTS,
  clock: Clock = noon(today),
): TodayState {
  let s = !saved ? freshDay(today) : saved.version === 1 ? fromV1(saved) : saved;
  if (s.day !== today) {
    const splits = Object.fromEntries(
      Object.entries(s.splits).map(([t, ids]) => [t, ids.filter((id) => !shouldMerge(s.decay[`${t}/${id}`] ?? FRESH_DECAY))]),
    );
    s = { ...s, day: today, current: undefined, finished: undefined, done: {}, finishedToday: [], splits };
  }
  if (s.current && !findNode(s, tasks, s.current)) s = { ...s, current: undefined };
  return s.current || s.finished ? s : start(s, tasks, today, weights, clock);
}

export function act(
  s: TodayState,
  action: TodayAction,
  tasks: readonly Task[],
  today: string,
  weights: EaseWeights = EVEN_WEIGHTS,
  clock: Clock = noon(today),
): TodayState {
  switch (action) {
    case "start":
      return start({ ...s, finished: undefined }, tasks, today, weights, clock);
    case "done":
      return done(s, tasks, today, weights, clock);
    case "smaller":
      return smaller(s, tasks, clock);
    case "again":
      // Say it again, in the simpler wording.
      return s.current ? { ...s, current: { ...s.current, reworded: true } } : s;
    case "notNow":
      return notNow(s, tasks, today, weights, clock);
  }
}

export type TodayView =
  | { kind: "step"; task: Task; text: string; why: string; first: boolean; key: string; shapeIndex: number; place: number; of: number }
  | { kind: "finished"; line: string }
  | { kind: "rest" }
  | { kind: "allDone" };

/** What to show. Exactly one thing. */
export function view(s: TodayState, tasks: readonly Task[]): TodayView {
  const found = s.current && findNode(s, tasks, s.current);
  if (s.current && found) {
    const { task, node, nodes } = found;
    // A smaller step adds its place among its siblings, so a split never repeats an outline.
    const piece = node.parent ? 1 + nodes.filter((n) => n.parent === node.parent).indexOf(node) : 0;
    return {
      kind: "step",
      task,
      text: s.current.reworded ? node.alt : node.label,
      why: s.current.why ?? whyThisStep(true, "amb"),
      first: s.lastStarted[task.id] !== s.day,
      key: `${task.id}/${node.id}`,
      // Changes with every new piece, so two in a row never share an outline.
      shapeIndex: (s.done[task.id] ?? []).length + piece,
      // "Step 3 of 7": where this step sits in the person's own version of the task.
      place: (s.done[task.id] ?? []).filter((id) => nodes.some((n) => n.id === id)).length + 1,
      of: nodes.length,
    };
  }
  const finished = s.finished && tasks.find((t) => t.id === s.finished);
  if (finished) return { kind: "finished", line: finished.doneLine };
  return tasks.every((t) => s.finishedToday.includes(t.id)) ? { kind: "allDone" } : { kind: "rest" };
}

// ---- the rules, in order ----

/** Done: practice, D and the outcome record go up; the MVT counts a finished entry step. */
function done(s: TodayState, tasks: readonly Task[], today: string, weights: EaseWeights, clock: Clock): TodayState {
  const found = s.current && findNode(s, tasks, s.current);
  if (!s.current || !found) return s;
  const { task, node, nodes } = found;
  const nodeKey = `${task.id}/${node.id}`;
  const stepKey = `${task.id}/${templateId(node)}`;
  const days = s.history?.[task.id] ?? [];
  const doneNodes = [...(s.done[task.id] ?? []), node.id];

  // The entry step of the ladder is finished once every piece of it is done.
  const entry = ladderOf(task)[mvtOf(s, task).level - 1];
  const entryDone = templateId(node) === entry && nodes.filter((n) => templateId(n) === entry).every((n) => doneNodes.includes(n.id));

  const next: TodayState = {
    ...s,
    lastStarted: { ...s.lastStarted, [task.id]: today },
    history: { ...s.history, [task.id]: days.at(-1) === today ? days : [...days, today].slice(-HISTORY_DAYS) },
    done: { ...s.done, [task.id]: doneNodes },
    practice: { ...s.practice, [nodeKey]: (s.practice[nodeKey] ?? 0) + 1 },
    decay: { ...s.decay, [stepKey]: onSuccess(s.decay[stepKey] ?? FRESH_DECAY, clock.now) },
    outcomes: noteOutcome(s, task.id, true),
    hours: noteHour(s.hours, clock.hour, true),
    mvt: entryDone ? { ...s.mvt, [task.id]: mvtSuccess(mvtOf(s, task), today, ladderOf(task).length) } : s.mvt,
  };

  // Mid-task, only this task's ready steps are offered, so the flow doesn't jump around.
  const pick = choose(next, [task], today, weights, clock);
  if (!pick) return { ...next, current: undefined, finished: task.id, finishedToday: [...next.finishedToday, task.id] };
  return { ...next, current: pick };
}

/**
 * Smaller (pressed): the step splits right away into its smaller steps, and D goes up by
 * one so the merge rule still waits for a run of successes. A step that is already as
 * small as it gets is said in simpler words instead.
 */
function smaller(s: TodayState, tasks: readonly Task[], clock: Clock): TodayState {
  const found = s.current && findNode(s, tasks, s.current);
  if (!s.current || !found) return s;
  const { task, node } = found;
  if (node.parent) return { ...s, current: { ...s.current, reworded: true } };
  const stepKey = `${task.id}/${node.id}`;
  const next = {
    ...s,
    decay: { ...s.decay, [stepKey]: onFailedStart(s.decay[stepKey] ?? FRESH_DECAY, clock.now) },
    splits: { ...s.splits, [task.id]: [...(s.splits[task.id] ?? []), node.id] },
  };
  const first = entryNode(personalNodes(task, next.splits[task.id]), node.id)!;
  return { ...next, current: { taskId: task.id, stepId: first, why: s.current.why } };
}

/** Not now: no comment. A failed start for K, R, H, D and the MVT; offer a different task. */
function notNow(s: TodayState, tasks: readonly Task[], today: string, weights: EaseWeights, clock: Clock): TodayState {
  const found = s.current && findNode(s, tasks, s.current);
  if (!s.current || !found) return s;
  const { task, node } = found;
  const stepKey = `${task.id}/${templateId(node)}`;
  const D = onFailedStart(s.decay[stepKey] ?? FRESH_DECAY, clock.now);
  const isEntry = templateId(node) === ladderOf(task)[mvtOf(s, task).level - 1];
  const split = !node.parent && shouldSplit(D);
  const next: TodayState = {
    ...s,
    skips: { ...s.skips, [`${task.id}/${node.id}`]: bump(s.skips[`${task.id}/${node.id}`], clock.now) },
    decay: { ...s.decay, [stepKey]: D },
    splits: split ? { ...s.splits, [task.id]: [...(s.splits[task.id] ?? []), node.id] } : s.splits,
    outcomes: noteOutcome(s, task.id, false),
    hours: noteHour(s.hours, clock.hour, false),
    mvt: isEntry ? { ...s.mvt, [task.id]: mvtFail(mvtOf(s, task), today, ladderOf(task).length) } : s.mvt,
  };
  return start(next, tasks, today, weights, clock, task.id);
}

/** Choose a step across all unfinished tasks; a task opened for the first time today starts at its MVT level. */
function start(s: TodayState, tasks: readonly Task[], today: string, weights: EaseWeights, clock: Clock, notNowTask?: string): TodayState {
  const open = tasks.filter((t) => !s.finishedToday.includes(t.id));
  const others = open.filter((t) => t.id !== notNowTask);
  const pick = choose(s, others, today, weights, clock) ?? choose(s, open, today, weights, clock);
  if (!pick) return { ...s, current: undefined };
  if (s.done[pick.taskId]) return { ...s, current: pick };

  // First time today: the MVT entry point (moved back after a quiet spell) sets what counts as done.
  const task = tasks.find((t) => t.id === pick.taskId)!;
  const nodes = personalNodes(task, s.splits[task.id] ?? []);
  const mvt = mvtOpen(mvtOf(s, task), today, ladderOf(task).length);
  return {
    ...s,
    mvt: { ...s.mvt, [task.id]: mvt },
    done: { ...s.done, [task.id]: [...startingDone(task, nodes, mvt.level)] },
    current: pick,
  };
}

/**
 * The scheduler (ALGORITHMS.md 3): every ready node of the given tasks goes into the
 * max-heap by P_hat = (1 - F) + alpha R + beta H - gamma K, and the top one is shown.
 */
function choose(s: TodayState, tasks: readonly Task[], today: string, weights: EaseWeights, clock: Clock): Current | undefined {
  const m: Multipliers = { amb: weights.vague, phys: weights.physical, nov: weights.novel, sens: weights.sensory };
  const H = hourRate(s.hours, clock.hour);
  const info = new Map<string, { F: number; dominant: ReturnType<typeof friction>["dominant"]; taskId: string; nodeId: string }>();
  const heap = new Scheduler();
  tasks.forEach((task, order) => {
    const nodes = personalNodes(task, s.splits[task.id] ?? []);
    const doneNodes = s.done[task.id] ?? [...startingDone(task, nodes, mvtOpen(mvtOf(s, task), today, ladderOf(task).length).level)];
    const R = recentRate(s.outcomes[task.id] ?? []);
    for (const id of new Frontier(nodes, doneNodes).available()) {
      const node = nodes.find((n) => n.id === id)!;
      const key = `${task.id}/${id}`;
      const { F, dominant } = friction(features(node.ease, s.practice[key] ?? 0), m);
      const c: Candidate = { key, P: pHat(F, R, H, decayedValue(s.skips[key], clock.now)), F, taskOrder: order };
      info.set(key, { F, dominant, taskId: task.id, nodeId: id });
      heap.update(c);
    }
  });
  const top = heap.peek();
  if (!top) return undefined;
  const chosen = info.get(top.key)!;
  const easiest = [...info.values()].every((x) => x.F >= chosen.F);
  return { taskId: chosen.taskId, stepId: chosen.nodeId, why: whyThisStep(easiest, chosen.dominant) };
}

function noteOutcome(s: TodayState, taskId: string, ok: boolean): Record<string, boolean[]> {
  return { ...s.outcomes, [taskId]: [...(s.outcomes[taskId] ?? []), ok].slice(-CONFIG.scheduler.n) };
}

const mvtOf = (s: TodayState, task: Task): MvtState => s.mvt[task.id] ?? FRESH_MVT;

function findNode(s: TodayState, tasks: readonly Task[], c: Current) {
  const task = tasks.find((t) => t.id === c.taskId);
  if (!task) return undefined;
  const nodes = personalNodes(task, s.splits[task.id] ?? []);
  const node = nodes.find((n) => n.id === c.stepId);
  return node && { task, node, nodes };
}
