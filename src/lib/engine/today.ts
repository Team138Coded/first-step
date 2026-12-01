import { findReady } from "./graph";
import { EVEN_WEIGHTS } from "./ease";
import { pickNext, type Candidate } from "./picker";
import { makeSmaller, shouldGoSmaller } from "./smaller";
import { FRESH_START, afterDone, afterGap, afterSmaller, missedDays, startingDone, type Steady } from "./steady";
import type { EaseWeights, Step, SubStep, Task } from "./types";

/*
 * The Today flow as one pure reducer: what the person is looking at, and what each
 * of the four answers ("I did it", "Make it smaller", "Say it again", "Not now") does.
 * Every rule comes from the engine modules; this file only puts them in order.
 */

/** The one step on screen. With `finerIndex`, a finer sub-step of it is showing instead. */
export type Current = { taskId: string; stepId: string; finerIndex?: number; reworded?: boolean };

export type TodayState = {
  version: 1;
  day: string; // ISO date, local time
  current?: Current;
  finished?: string; // task id just finished; shows its quiet done line
  done: Record<string, string[]>; // per task, steps done today (including the starting point)
  finishedToday: string[];
  steady: Record<string, Steady>; // per task, kept across days
  skips: Record<string, number>; // per step, "not now" count, kept across days
  lastStarted: Record<string, string>; // per task, last day a step was done
  history?: Record<string, string[]>; // per task, the recent days a step was done (for the caregiver view)
};

/** How many recent active days to keep per task: enough for "most days this week". */
export const HISTORY_DAYS = 14;

export type TodayAction = "done" | "smaller" | "again" | "notNow" | "start";

/** A task counts as recently started if a step was done within the last three days. */
export const RECENT_DAYS = 3;

export function freshDay(day: string): TodayState {
  return { version: 1, day, done: {}, finishedToday: [], steady: {}, skips: {}, lastStarted: {} };
}

/**
 * Call when Today opens. A new day starts clean (progress and finished tasks reset;
 * starting points, skips and recent starts carry over). A step that no longer
 * exists in the data is dropped. Then, if nothing is on screen, pick a first step.
 */
export function openToday(
  saved: TodayState | undefined,
  tasks: readonly Task[],
  today: string,
  weights: EaseWeights = EVEN_WEIGHTS,
): TodayState {
  let s = saved ?? freshDay(today);
  if (s.day !== today) {
    s = { ...s, day: today, current: undefined, finished: undefined, done: {}, finishedToday: [] };
  }
  if (s.current && !findStep(tasks, s.current)) s = { ...s, current: undefined };
  return s.current || s.finished ? s : start(s, tasks, today, weights);
}

export function act(
  s: TodayState,
  action: TodayAction,
  tasks: readonly Task[],
  today: string,
  weights: EaseWeights = EVEN_WEIGHTS,
): TodayState {
  switch (action) {
    case "start":
      return start({ ...s, finished: undefined }, tasks, today, weights);
    case "done":
      return done(s, tasks, today, weights);
    case "smaller":
      return smaller(s, tasks, today);
    case "again":
      // Say it again, in the simpler wording.
      return s.current ? { ...s, current: { ...s.current, reworded: true } } : s;
    case "notNow":
      return notNow(s, tasks, today, weights);
  }
}

export type TodayView =
  | { kind: "step"; task: Task; text: string; first: boolean; key: string; shapeIndex: number }
  | { kind: "finished"; line: string }
  | { kind: "rest" }
  | { kind: "allDone" };

/** What to show. Exactly one thing. */
export function view(s: TodayState, tasks: readonly Task[]): TodayView {
  const found = s.current && findStep(tasks, s.current);
  if (s.current && found) {
    const { task, step } = found;
    const piece: SubStep = s.current.finerIndex === undefined ? step : step.finer![s.current.finerIndex];
    const doneCount = (s.done[task.id] ?? []).length;
    return {
      kind: "step",
      task,
      text: s.current.reworded ? piece.alt : piece.label,
      first: s.lastStarted[task.id] !== s.day,
      key: `${task.id}/${piece.id}`,
      // Changes with every new piece, so two in a row never share an outline.
      shapeIndex: doneCount + (s.current.finerIndex === undefined ? 0 : s.current.finerIndex + 1),
    };
  }
  const finished = s.finished && tasks.find((t) => t.id === s.finished);
  if (finished) return { kind: "finished", line: finished.doneLine };
  return tasks.every((t) => s.finishedToday.includes(t.id)) ? { kind: "allDone" } : { kind: "rest" };
}

// ---- the rules, in order ----

/** Done: the next finer sub-step, or the step is done and the task moves on. */
function done(s: TodayState, tasks: readonly Task[], today: string, weights: EaseWeights): TodayState {
  const found = s.current && findStep(tasks, s.current);
  if (!s.current || !found) return s;
  const { task, step } = found;
  const lastStarted = { ...s.lastStarted, [task.id]: today };
  const days = s.history?.[task.id] ?? [];
  const history = { ...s.history, [task.id]: days.at(-1) === today ? days : [...days, today].slice(-HISTORY_DAYS) };

  // Inside a finer version: move to the next sub-step until they're all done.
  const nextFiner = (s.current.finerIndex ?? -1) + 1;
  if (s.current.finerIndex !== undefined && nextFiner < (step.finer?.length ?? 0)) {
    return { ...s, lastStarted, history, current: { ...s.current, finerIndex: nextFiner, reworded: false } };
  }

  const doneSteps = [...(s.done[task.id] ?? []), step.id];
  const skips = { ...s.skips };
  delete skips[step.id]; // done now, so its skips no longer count
  const next: TodayState = {
    ...s,
    lastStarted,
    history,
    skips,
    done: { ...s.done, [task.id]: doneSteps },
    steady: { ...s.steady, [task.id]: afterDone(steadyOf(s, task.id), task, today) },
  };

  // Mid-task, only this task's ready steps are offered, so the flow doesn't jump around.
  const ready = findReady(task.steps, new Set(doneSteps)).map((st) => ({ taskId: task.id, step: st }));
  const pick = pickNext(ready, { weights, recentlyStarted: recent(next, today) });
  if (!pick) {
    return { ...next, current: undefined, finished: task.id, finishedToday: [...next.finishedToday, task.id] };
  }
  return { ...next, current: present(next, pick) };
}

/** Smaller: the finer sub-steps replace the step, or else the simpler wording. Counts toward steady. */
function smaller(s: TodayState, tasks: readonly Task[], today: string): TodayState {
  const found = s.current && findStep(tasks, s.current);
  if (!s.current || !found) return s;
  const { task, step } = found;
  const steady = { ...s.steady, [task.id]: afterSmaller(steadyOf(s, task.id), task, today) };
  const inFiner = s.current.finerIndex !== undefined;
  const result = makeSmaller(inFiner ? step.finer![s.current.finerIndex!] : step);
  const current = "finer" in result ? { ...s.current, finerIndex: 0, reworded: false } : { ...s.current, reworded: true };
  return { ...s, steady, current };
}

/** Not now: no comment. Count the skip and offer a different task. */
function notNow(s: TodayState, tasks: readonly Task[], today: string, weights: EaseWeights): TodayState {
  if (!s.current) return s;
  const { taskId, stepId } = s.current;
  const skipped = { ...s, skips: { ...s.skips, [stepId]: (s.skips[stepId] ?? 0) + 1 } };
  return start(skipped, tasks, today, weights, taskId);
}

/** Choose a step across all unfinished tasks, starting each new task at its own level. */
function start(s: TodayState, tasks: readonly Task[], today: string, weights: EaseWeights, notNowTask?: string): TodayState {
  const candidates: Candidate[] = tasks
    .filter((t) => !s.finishedToday.includes(t.id))
    .flatMap((t) => findReady(t.steps, new Set(doneFor(s, t, today))).map((step) => ({ taskId: t.id, step })));
  const pick = pickNext(candidates, { weights, recentlyStarted: recent(s, today), notNowTask });
  if (!pick) return { ...s, current: undefined };

  const task = tasks.find((t) => t.id === pick.taskId)!;
  if (s.done[task.id]) return { ...s, current: present(s, pick) };

  // First time today: the starting point (after any missed days) becomes this task's done list.
  const steady = afterGap(steadyOf(s, task.id), task, today);
  const next = {
    ...s,
    steady: { ...s.steady, [task.id]: steady },
    done: { ...s.done, [task.id]: [...startingDone(task, steady.level)] },
  };
  return { ...next, current: present(next, pick) };
}

/** Steps already done for a task: today's list, or where it would start if opened now. */
function doneFor(s: TodayState, task: Task, today: string): string[] {
  return s.done[task.id] ?? [...startingDone(task, afterGap(steadyOf(s, task.id), task, today).level)];
}

/** Show a step. If it has been skipped twice, its finer version goes up instead. */
function present(s: TodayState, pick: Candidate): Current {
  const step = pick.step as Step;
  const goFiner = shouldGoSmaller(s.skips[step.id] ?? 0, false) && "finer" in makeSmaller(step);
  return { taskId: pick.taskId, stepId: step.id, ...(goFiner && { finerIndex: 0 }) };
}

function recent(s: TodayState, today: string): Set<string> {
  return new Set(
    Object.entries(s.lastStarted)
      .filter(([, day]) => missedDays(day, today) < RECENT_DAYS)
      .map(([id]) => id),
  );
}

function steadyOf(s: TodayState, taskId: string): Steady {
  return s.steady[taskId] ?? FRESH_START;
}

function findStep(tasks: readonly Task[], c: Current): { task: Task; step: Step } | undefined {
  const task = tasks.find((t) => t.id === c.taskId);
  const step = task?.steps.find((st) => st.id === c.stepId);
  if (!task || !step) return undefined;
  if (c.finerIndex !== undefined && !step.finer?.[c.finerIndex]) return undefined;
  return { task, step };
}
