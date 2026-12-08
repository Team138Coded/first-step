import { describe, expect, it } from "vitest";
import { CONFIG } from "@/core/config.ts";
import { checkInNow, planWeek, weekSentences, type Plan } from "@/lib/engine/checkins";

const h = (hours: number) => hours * 60;
const plan: Plan = { caregiver: { start: h(9), end: h(18) }, routine: { start: h(8), end: h(21) }, gap: h(2), max: 2 };

describe("planWeek: the caregiver plan on the core CSP", () => {
  it("places the wanted number every day, inside both windows and far enough apart", () => {
    const w = planWeek(plan);
    expect(w.ok).toBe(true);
    if (!w.ok) return;
    expect(w.days).toHaveLength(7);
    for (const day of w.days) {
      expect(day).toHaveLength(2);
      for (const t of day) expect(t >= h(9) && t < h(18)).toBe(true);
      expect(day[1] - day[0]).toBeGreaterThanOrEqual(h(2));
    }
  });
  it("never asks for more than the person's daily limit, whatever the plan says", () => {
    const w = planWeek({ ...plan, max: 6 });
    if (w.ok) for (const day of w.days) expect(day.length).toBeLessThanOrEqual(CONFIG.csp.maxPerDay.user);
  });
  it("relaxes the number wanted before giving up: one a day when two don't fit", () => {
    const w = planWeek({ ...plan, caregiver: { start: h(10), end: h(12) } });
    expect(w).toEqual({ ok: true, days: Array(7).fill([h(10)]) });
  });
  it("says in words what blocks it when nothing fits", () => {
    const w = planWeek({ ...plan, caregiver: { start: h(6), end: h(7) } });
    expect(w.ok).toBe(false);
    if (!w.ok) expect(w.message).toMatch(/free time/);
  });
  it("prefers the hours when the person tends to start things", () => {
    const w = planWeek({ ...plan, max: 1 }, (hour) => (hour >= 15 ? 0.9 : 0.1));
    if (w.ok) for (const day of w.days) expect(day[0]).toBeGreaterThanOrEqual(h(15));
  });
});

describe("checkInNow: a planned check-in shows once, never piling up", () => {
  it("shows the latest one due, once, and later ones only after the gap", () => {
    expect(checkInNow([h(10), h(16)], h(9), [], h(2))).toBeUndefined();
    expect(checkInNow([h(10), h(16)], h(10), [], h(2))).toBe(h(10));
    expect(checkInNow([h(10), h(16)], h(11), [h(10)], h(2))).toBeUndefined();
    expect(checkInNow([h(10), h(16)], h(16), [h(10)], h(2))).toBe(h(16));
  });
  it("opening the app late shows one check-in, not every missed one", () => {
    expect(checkInNow([h(10), h(16)], h(17), [], h(2))).toBe(h(16));
    expect(checkInNow([h(10), h(16)], h(17) + 5, [h(17)], h(2))).toBeUndefined();
  });

  // The week-long simulation the prompt asks for: the app open all day, every day, checked every five minutes.
  it("a simulated week: never more than the plan a day, never closer than the gap", () => {
    const w = planWeek(plan);
    if (!w.ok) throw new Error(w.message);
    for (const today of w.days) {
      const shown: number[] = [];
      for (let m = 0; m < 1440; m += 5) {
        if (checkInNow(today, m, shown, plan.gap) !== undefined) shown.push(m);
      }
      expect(shown.length).toBe(today.length);
      expect(shown.length).toBeLessThanOrEqual(CONFIG.csp.maxPerDay.user);
      for (let i = 1; i < shown.length; i++) expect(shown[i] - shown[i - 1]).toBeGreaterThanOrEqual(plan.gap);
      for (const m of shown) expect(m >= plan.routine.start && m < plan.routine.end).toBe(true);
    }
  });
});

describe("weekSentences", () => {
  it("says every day once when the days match", () => {
    expect(weekSentences(Array(7).fill([h(10), h(16)]))).toEqual(["Check-ins could be every day at ten in the morning and four in the afternoon."]);
  });
  it("names each day when they differ, with no numbers", () => {
    const lines = weekSentences([[h(10)], [h(11)], [h(10)], [h(10)], [h(10)], [h(10)], [h(10)]]);
    expect(lines[0]).toBe("Check-ins could be at these times:");
    expect(lines[2]).toBe("Tuesday: eleven in the morning.");
    expect(lines.join(" ")).not.toMatch(/\d/);
  });
});
