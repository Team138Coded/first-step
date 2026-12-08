import { describe, expect, it } from "vitest";
import { CONFIG } from "@/core/config.ts";
import { schedule, whyNoSchedule, type Blocker, type CheckIn, type Person, type Problem } from "@/core/csp.ts";

const H = 60;

/**
 * A week-long simulated schedule (ALGORITHMS.md 6): two check-ins a day for both people and
 * three follow-ups for the caregiver only, each after its task window. Counted directly here,
 * not through satisfiesHard, so the test does not trust the code it checks.
 */
const daily: CheckIn[] = Array.from({ length: 7 }, (_, d) => [
  { id: `d${d}-a`, day: d, notifies: ["user", "caregiver"] as const },
  { id: `d${d}-b`, day: d, after: `d${d}-a`, notifies: ["user", "caregiver"] as const },
]).flat();
const followUps: CheckIn[] = [1, 3, 5].map((d) => ({ id: `f${d}`, day: d, notBefore: d * 1440 + 15 * H, notifies: ["caregiver"] as const }));
const week: Problem = {
  checkIns: [...daily, ...followUps],
  caregiverFree: [{ start: 9 * H, end: 12 * H }, { start: 15 * H, end: 20 * H }],
  userBusy: [{ start: 0, end: 8 * H }, { start: 12 * H, end: 13 * H }, { start: 18 * H, end: 19 * H }, { start: 22 * H, end: 1440 }],
};

describe("a week of check-ins never over-notifies", () => {
  const r = schedule(week);
  it("finds a schedule", () => expect(r.ok).toBe(true));
  if (!r.ok) return;
  const at = (who: Person) => week.checkIns.filter((c) => c.notifies.includes(who)).map((c) => r.times[c.id]).sort((a, b) => a - b);

  for (const who of ["user", "caregiver"] as const) {
    it(`${who}: at most ${CONFIG.csp.maxPerDay[who]} a day, every day of the week`, () => {
      for (let d = 0; d < 7; d++) expect(at(who).filter((t) => Math.floor(t / 1440) === d).length).toBeLessThanOrEqual(CONFIG.csp.maxPerDay[who]);
    });
    it(`${who}: never two within ${CONFIG.csp.minGapMinutes} minutes`, () => {
      const ts = at(who);
      for (let i = 1; i < ts.length; i++) expect(ts[i] - ts[i - 1]).toBeGreaterThanOrEqual(CONFIG.csp.minGapMinutes);
    });
  }
  it("every check-in is in the caregiver's free time and outside the person's busy times", () => {
    for (const t of Object.values(r.times)) {
      const m = t % 1440;
      expect(week.caregiverFree.some((w) => m >= w.start && m < w.end)).toBe(true);
      expect(week.userBusy.some((w) => m >= w.start && m < w.end)).toBe(false);
    }
  });
  it("follow-ups come after their task window, and each day's second check-in after its first", () => {
    for (const f of followUps) expect(r.times[f.id]).toBeGreaterThanOrEqual(f.notBefore!);
    for (let d = 0; d < 7; d++) expect(r.times[`d${d}-b`]).toBeGreaterThan(r.times[`d${d}-a`]);
  });
});

describe("whyNoSchedule", () => {
  it.each(["availability", "gap", "perDay", "order"] as Blocker[])("%s: one plain sentence that says what would help, no numbers", (b) => {
    const s = whyNoSchedule(b);
    expect(s).toMatch(/would help\.$/);
    expect(s).not.toMatch(/\d/);
  });
  it("names the blocker a real infeasible problem reports", () => {
    const r = schedule({ ...week, caregiverFree: [{ start: 12 * H, end: 13 * H }] });
    expect(r).toEqual({ ok: false, blocking: "availability" });
    if (!r.ok) expect(whyNoSchedule(r.blocking)).toMatch(/free time/);
  });
});
