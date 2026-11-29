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
