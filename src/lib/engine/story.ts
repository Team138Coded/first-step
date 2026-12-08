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
};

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

/** A level up (Chapter 2 the first time) or a kind reset since Today was last open. */
export function levelChange(log: StoryLog, state: TodayState): { moment?: MomentId; levels: Record<string, number> } {
  const levels = Object.fromEntries(Object.entries(state.mvt).map(([id, m]) => [id, m.level]));
  const ids = Object.keys(levels).filter((id) => id in log.levels);
  const up = ids.some((id) => levels[id] > log.levels[id]);
  const down = ids.some((id) => levels[id] < log.levels[id]);
  const moment = up ? (log.seen["chapter-2"] ? "level-up" : "chapter-2") : down ? "kind-reset" : undefined;
  return { moment, levels: { ...log.levels, ...levels } };
}
