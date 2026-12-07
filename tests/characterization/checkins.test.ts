import { describe, expect, it } from "vitest";
import { checkinSentence, scheduleCheckins, type CheckinRules } from "@/lib/engine/checkins";

const normal: CheckinRules = {
  caregiverFree: [{ start: 540, end: 720 }, { start: 960, end: 1140 }],
  personRoutine: [{ start: 480, end: 1260 }],
  minGap: 90,
  maxPerDay: 3,
};
const RULES: Record<string, CheckinRules> = {
  normal,
  noOverlap: { ...normal, caregiverFree: [{ start: 300, end: 360 }] },
  tight: { ...normal, minGap: 240, maxPerDay: 2 },
};

describe("check-in schedule, golden trace", () => {
  for (const [name, rules] of Object.entries(RULES)) {
    it(name, () => {
      const times = scheduleCheckins(rules);
      expect({ times, sentence: checkinSentence(times) }).toMatchSnapshot();
    });
  }
});
