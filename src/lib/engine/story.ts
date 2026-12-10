import type { MomentId } from "@/data/story";
import { MOMENTS } from "@/data/story";
import type { StorySetting } from "@/lib/store/settings";
import type { TodayAction, TodayState } from "./today";

/*
 * When a story moment shows (DESIGN.md 7.7). Pure, so the rules are tested apart from the
 * screen. Chapters show once ever; other moments at most once a day, so they stay rare.
 */

export type StoryLog = {
  version: 1;
  /** Moment id: the last day it was shown. */
  seen: Record<string, string>;
  /** Task id: the MVT level last seen on Today, to notice a level up or a kind reset. */
  levels: Record<string, number>;
  firstHop: boolean;
  /** The moment on screen until it is skipped, so it survives a reload. */
  showing?: MomentId;
  /** Today's helper check-ins: the minutes they showed, and the Keeper's last answer. */
  checkins?: { day: string; shown: number[]; answer?: CheckInAnswer };
  /** Subjects already opened, in order: each is a branch of the tree. */
  branches?: string[];
};

/** Wave back (say hello), wait (answer later from Today), or not now. */
export type CheckInAnswer = "wave" | "wait" | "notNow";

export const FRESH_STORY: StoryLog = { version: 1, seen: {}, levels: {}, firstHop: false };

/** Off shows nothing; Light shows chapters only; On shows every moment. */
export const allowed = (id: MomentId, setting: StorySetting) =>
  setting === "on" || (setting === "light" && MOMENTS[id].chapter);

export function due(log: StoryLog, id: MomentId, day: string, setting: StorySetting): boolean {
  if (!allowed(id, setting)) return false;
  const last = log.seen[id];
  return MOMENTS[id].chapter ? !last : last !== day;
}

export const markSeen = (log: StoryLog, id: MomentId, day: string): StoryLog => ({ ...log, seen: { ...log.seen, [id]: day } });

/** Put a moment on screen and count it as seen today. */
export const showMoment = (log: StoryLog, id: MomentId, day: string): StoryLog => ({ ...markSeen(log, id, day), showing: id });

/** The moment an answer on Today earns, if any: finishing a job, a first step, or splitting. */
export function momentAfter(prev: TodayState, next: TodayState, action: TodayAction): MomentId | undefined {
  if (action === "smaller" && next.current?.stepId !== prev.current?.stepId) return "smaller";
  if (action !== "done" || !prev.current) return undefined;
  if (next.finished === prev.current.taskId) return "job-done";
  if (prev.lastStarted[prev.current.taskId] !== prev.day) return "first-step";
  return undefined;
}

/**
 * A subject opened: remember its branch, and greet a new one with the "new branch" moment.
 * The first branch is Chapter 3's, so only the second and later get it; like every moment it
 * waits for nothing else on screen and follows the story setting. Unchanged if already known.
 */
export function openBranch(log: StoryLog, subjectId: string, day: string, setting: StorySetting): StoryLog {
  const branches = log.branches ?? [];
  if (branches.includes(subjectId)) return log;
  const next = { ...log, branches: [...branches, subjectId] };
  return branches.length > 0 && !log.showing && due(log, "new-branch", day, setting) ? showMoment(next, "new-branch", day) : next;
}

/** Chapters 4 to 6 unlock by finished small things, never by days (DESIGN.md 7.5). */
export const STORM_AT = 20;
export const LETTER_AT = 35;
export const FLIGHT_AT = 50;
/** The finale comes earlier, at this many, once a learning path has started. */
export const FLIGHT_WITH_PATH_AT = 40;
/** After Owl's letter a neighbour returns every 15 finished steps (owners' choice, 2026-12-10). */
export const VISITS: readonly (readonly [MomentId, number])[] = [
  ["sparrow-visit", 50],
  ["heron-visit", 65],
  ["magpie-visit", 80],
];

/**
 * The next chapter or neighbour visit that `steps` finished small things have earned and the log has not shown,
 * in story order, so a big jump (a seeded demo) still plays them one at a time. O(1).
 */
export function milestone(log: StoryLog, steps: number, pathStarted: boolean): MomentId | undefined {
  if (steps >= STORM_AT && !log.seen["chapter-4"]) return "chapter-4";
  if (steps >= LETTER_AT && !log.seen["chapter-5"]) return "chapter-5";
  if ((steps >= FLIGHT_AT || (pathStarted && steps >= FLIGHT_WITH_PATH_AT)) && !log.seen["chapter-6"]) return "chapter-6";
  return VISITS.find(([id, at]) => steps >= at && !log.seen[id])?.[0];
}

/** A level up (Chapter 2 the first time) or a kind reset since Today was last open. */
export function levelChange(log: StoryLog, state: TodayState): { moment?: MomentId; levels: Record<string, number> } {
  const levels = Object.fromEntries(Object.entries(state.mvt).map(([id, m]) => [id, m.level]));
  const ids = Object.keys(levels).filter((id) => id in log.levels);
  const up = ids.some((id) => levels[id] > log.levels[id]);
  const down = ids.some((id) => levels[id] < log.levels[id]);
  const moment = up ? (log.seen["chapter-2"] ? "level-up" : "chapter-2") : down ? "kind-reset" : undefined;
  return { moment, levels: { ...log.levels, ...levels } };
}

/*
 * Helper check-ins (DESIGN.md 7.4). Not a reward moment, so not once a day: how often they show
 * is set by the week plan and checkInNow (never more than planned, never inside the gap).
 */

/** The minutes a check-in has shown today. */
export const shownToday = (log: StoryLog, day: string): number[] => (log.checkins?.day === day ? log.checkins.shown : []);

/** A check-in is due: put the helper moment on screen and remember when. */
export const noteCheckIn = (log: StoryLog, day: string, minute: number): StoryLog => ({
  ...markSeen(log, "helper", day),
  showing: "helper",
  checkins: { day, shown: [...shownToday(log, day), minute] },
});

/** The Keeper's answer closes the check-in and is kept for today. */
export const answerCheckIn = (log: StoryLog, answer: CheckInAnswer): StoryLog => ({
  ...log,
  showing: undefined,
  checkins: log.checkins && { ...log.checkins, answer },
});
