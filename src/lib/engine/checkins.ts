import { CONFIG } from "@/core/config.ts";
import { schedule, whyNoSchedule, type Blocker, type CheckIn } from "@/core/csp.ts";

/** A stretch of the day in minutes after midnight. 9:00 to 10:30 is { start: 540, end: 630 }. */
export type Window = { start: number; end: number };

export type CheckinRules = {
  caregiverFree: Window[]; // when the caregiver can check in
  personRoutine: Window[]; // when a check-in fits the person's day
  minGap: number; // minutes between check-ins, at least
  maxPerDay: number; // the agreed number, never more
};

/** Check-ins land on quarter hours, so times read naturally. */
export const SLOT = 15;

const roundUpToSlot = (minutes: number) => Math.ceil(minutes / SLOT) * SLOT;

/** The times that sit inside both a caregiver window and a routine window. */
export function overlaps(a: readonly Window[], b: readonly Window[]): Window[] {
  return a
    .flatMap((x) => b.map((y) => ({ start: Math.max(x.start, y.start), end: Math.min(x.end, y.end) })))
    .filter((w) => w.start < w.end)
    .sort((x, y) => x.start - y.start);
}

/**
 * Pick check-in times: only where the caregiver is free and the routine allows,
 * at least `minGap` minutes apart, never more than `maxPerDay`. Takes the earliest
 * times that fit, which also fits the most check-ins.
 * Returns [] when no time works; the caregiver view says so in plain words.
 */
export function scheduleCheckins(rules: CheckinRules): number[] {
  const gap = Math.max(rules.minGap, SLOT); // never two check-ins in the same slot
  const times: number[] = [];

  for (const w of overlaps(rules.caregiverFree, rules.personRoutine)) {
    const last = times.at(-1);
    let t = roundUpToSlot(last === undefined ? w.start : Math.max(w.start, last + gap));
    while (t <= w.end && times.length < rules.maxPerDay) {
      times.push(t);
      t = roundUpToSlot(t + gap);
    }
  }
  return times;
}

const HOUR_WORDS = ["twelve", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven"];

/**
 * A time of day in words, so the caregiver view needs no numbers:
 * 630 minutes is "half past ten in the morning", 720 is "noon".
 */
export function timeInWords(minutes: number): string {
  const m = ((Math.round(minutes / SLOT) * SLOT) % 1440 + 1440) % 1440;
  const hour = Math.floor(m / 60);
  const past = m % 60;
  if (m === 720) return "noon";
  if (m === 0) return "midnight";
  const part = hour < 12 ? "in the morning" : hour < 17 ? "in the afternoon" : hour < 21 ? "in the evening" : "at night";
  const words = (h: number) => HOUR_WORDS[h % 12];
  if (past === 0) return `${words(hour)} ${part}`;
  if (past === 15) return `quarter past ${words(hour)} ${part}`;
  if (past === 30) return `half past ${words(hour)} ${part}`;
  // Quarter to: name the next hour, and its part of the day.
  const next = hour + 1;
  if (next === 12) return "quarter to noon";
  const nextPart = next < 12 ? "in the morning" : next < 17 ? "in the afternoon" : next < 21 ? "in the evening" : "at night";
  return `quarter to ${words(next)} ${nextPart}`;
}

/** The planned check-ins as one plain sentence. */
export function checkinSentence(times: readonly number[]): string {
  if (times.length === 0) return "No time fits both windows yet. A longer window or a shorter gap would help.";
  const words = times.map(timeInWords);
  const list = words.length < 2 ? words[0] : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
  return `Check-ins could be at ${list}.`;
}

/*
 * The week plan (ALGORITHMS.md 6) on the core CSP: AC-3, then backtracking with MRV and forward
 * checking. This replaces scheduleCheckins on screen; that greedy one-day version stays only for
 * its golden trace until the owners agree to delete it.
 */

/** The plan the caregiver sets: when they are free, the person's day, the gap, and how many a day. */
export type Plan = { caregiver: Window; routine: Window; gap: number; max: number };

/** Monday first: day 0 of the plan is this week's Monday, so the times hold steady all week. */
export type WeekPlan = { ok: true; days: number[][] } | { ok: false; message: string };

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** Today's place in the plan's week (Monday is 0). */
export const weekday = (date: Date) => (date.getDay() + 6) % 7;

/**
 * Check-in times for each day of the week. The number a day is a wish, so it is relaxed first:
 * try the most allowed, then one fewer. Only when even one a day cannot fit does it say, in
 * words, which hard rule blocks it. Never more than the person's daily limit in CONFIG.
 */
export function planWeek(plan: Plan, hourRate?: (hour: number) => number): WeekPlan {
  const caps = CONFIG.csp.maxPerDay;
  const most = Math.min(plan.max, caps.user, caps.caregiver);
  const userBusy = [{ start: 0, end: plan.routine.start }, { start: plan.routine.end, end: 1440 }].filter((w) => w.start < w.end);
  let blocking: Blocker = "availability";
  for (let n = most; n >= 1; n--) {
    const checkIns: CheckIn[] = Array.from({ length: 7 }, (_, d) =>
      // Each day's later check-ins come after its earlier ones: this also stops the solver trying every order.
      Array.from({ length: n }, (_, i) => ({ id: `${d}-${i}`, day: d, after: i ? `${d}-${i - 1}` : undefined, notifies: ["user", "caregiver"] as const })),
    ).flat();
    const r = schedule({
      checkIns,
      caregiverFree: [plan.caregiver],
      userBusy,
      minGapMinutes: plan.gap,
      maxPerDay: { user: n, caregiver: n },
      hourRate,
    });
    if (r.ok) return { ok: true, days: Array.from({ length: 7 }, (_, d) => checkIns.filter((c) => c.day === d).map((c) => r.times[c.id] - d * 1440).sort((a, b) => a - b)) };
    blocking = r.blocking;
  }
  return { ok: false, message: whyNoSchedule(blocking) };
}

/**
 * The planned check-in to show now, if any. Only the latest one due shows (opening the app late
 * never brings a pile of missed ones), never more than planned today, and never sooner than the
 * gap after the last one shown. `shown` holds the minutes when check-ins were shown today.
 */
export function checkInNow(today: readonly number[], minute: number, shown: readonly number[], gap: number): number | undefined {
  if (shown.length >= today.length) return undefined;
  const last = shown.at(-1);
  if (last !== undefined && minute - last < gap) return undefined;
  return today.filter((t) => t <= minute && (last === undefined || t > last)).at(-1);
}

const listWords = (times: readonly number[]) => {
  const words = times.map(timeInWords);
  return words.length < 2 ? words[0] : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
};

/** The week's check-ins in words: one sentence when every day matches, else one line a day. */
export function weekSentences(days: readonly (readonly number[])[]): string[] {
  const same = days.every((d) => d.join() === days[0].join());
  if (same) return [`Check-ins could be every day at ${listWords(days[0])}.`];
  return ["Check-ins could be at these times:", ...days.map((d, i) => `${DAYS[i]}: ${listWords(d)}.`)];
}
