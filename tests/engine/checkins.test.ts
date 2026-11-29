import { describe, expect, it } from "vitest";
import { overlaps, scheduleCheckins, type CheckinRules } from "@/lib/engine/checkins";

const h = (hours: number) => hours * 60;

const rules: CheckinRules = {
  caregiverFree: [{ start: h(9), end: h(12) }, { start: h(17), end: h(19) }],
  personRoutine: [{ start: h(10), end: h(20) }],
  minGap: h(2),
  maxPerDay: 3,
};

describe("overlaps", () => {
  it("keeps only the times inside both lists", () => {
    expect(overlaps(rules.caregiverFree, rules.personRoutine)).toEqual([
      { start: h(10), end: h(12) },
      { start: h(17), end: h(19) },
    ]);
  });

  it("is empty when the windows never meet", () => {
    expect(overlaps([{ start: h(9), end: h(10) }], [{ start: h(10), end: h(11) }])).toEqual([]);
  });
});

describe("scheduleCheckins", () => {
  it("fits check-ins inside both windows, far enough apart", () => {
    expect(scheduleCheckins(rules)).toEqual([h(10), h(12), h(17)]);
  });

  it("never schedules more than the agreed number", () => {
    expect(scheduleCheckins({ ...rules, maxPerDay: 2 })).toEqual([h(10), h(12)]);
  });

  it("keeps the gap across separate windows", () => {
    const times = scheduleCheckins({ ...rules, minGap: h(6), maxPerDay: 5 });
    expect(times).toEqual([h(10), h(17)]);
  });

  it("lands on quarter hours", () => {
    const times = scheduleCheckins({ ...rules, caregiverFree: [{ start: 607, end: h(12) }], minGap: 50 });
    expect(times).toEqual([615, 675]); // 735 would fall after the window closes at 720
  });

  it("never puts two check-ins in the same slot, even with no gap set", () => {
    const times = scheduleCheckins({ ...rules, minGap: 0, maxPerDay: 3 });
    expect(new Set(times).size).toBe(3);
  });

  it("returns no schedule when the caregiver is never free during the routine", () => {
    expect(scheduleCheckins({ ...rules, caregiverFree: [{ start: h(6), end: h(9) }] })).toEqual([]);
  });

  it("returns no schedule when a window is too short to reach a quarter hour", () => {
    expect(scheduleCheckins({ ...rules, caregiverFree: [{ start: 601, end: 610 }] })).toEqual([]);
  });

  it("returns no schedule when the agreed number is zero", () => {
    expect(scheduleCheckins({ ...rules, maxPerDay: 0 })).toEqual([]);
  });

  it("returns no schedule with no windows at all", () => {
    expect(scheduleCheckins({ ...rules, caregiverFree: [], personRoutine: [] })).toEqual([]);
  });
});
