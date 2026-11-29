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
