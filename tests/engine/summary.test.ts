import { describe, expect, it } from "vitest";
import { tasks, topics } from "@/data";
import { checkinSentence, scheduleCheckins, timeInWords } from "@/lib/engine/checkins";
import { planLesson } from "@/lib/engine/learn";
import { learnSentences, todaySentences } from "@/lib/engine/summary";
import { freshDay, type TodayState } from "@/lib/engine/today";

const DAY = "2026-11-29";
const lastDays = (n: number) => Array.from({ length: n }, (_, i) => `2026-11-${String(29 - i).padStart(2, "0")}`).reverse();
const noDigits = (lines: string[]) => lines.forEach((l) => expect(l).not.toMatch(/\d/));

function state(change: Partial<TodayState>): TodayState {
  return { ...freshDay(DAY), ...change };
}

describe("todaySentences", () => {
  it("says nothing is here yet, kindly, before anything has happened", () => {
    expect(todaySentences(undefined, tasks, DAY, "Sam")).toEqual([
      "Nothing here yet. Once Sam starts a step, you'll see how it's going here.",
    ]);
    expect(todaySentences(state({}), tasks, DAY)).toEqual([
      "Nothing here yet. Once they start a step, you'll see how it's going here.",
    ]);
  });

  it("describes how often in words: most days, some days, once", () => {
    const s = state({ history: { breakfast: lastDays(6), teeth: ["2026-11-27", DAY], dressed: [DAY] } });
    expect(todaySentences(s, tasks, DAY, "Sam")).toEqual([
      "Sam has started making breakfast most days this week.",
      "Sam has started brushing teeth on some days this week.",
      "Sam started getting dressed once this week.",
    ]);
  });

  it("is gentle when a task hasn't come up, with no blame", () => {
    const s = state({ history: { teeth: ["2026-11-10"] } });
    expect(todaySentences(s, tasks, DAY, "Sam")).toEqual(["Brushing teeth hasn't come up this week. It will start small next time."]);
  });

  it("notices when a task is getting easier, and when a step has felt big", () => {
    const s = state({
      history: { breakfast: [DAY] },
      steady: { breakfast: { level: 1, doneInARow: 0, smallerInARow: 0 } },
      skips: { "pour-cereal": 2 },
    });
    expect(todaySentences(s, tasks, DAY, "Sam")).toEqual([
      "Sam started making breakfast once this week.",
      "Making breakfast is getting easier: First Step now starts a little further along.",
      '"Pour cereal into the bowl" has felt big lately, so it comes in smaller pieces now.',
    ]);
  });

  it("uses 'they' with verbs that agree when there's no name", () => {
    const s = state({ history: { breakfast: lastDays(6) } });
    expect(todaySentences(s, tasks, DAY)).toEqual(["They have started making breakfast most days this week."]);
  });

  it("never contains a number", () => {
    const s = state({
      history: { breakfast: lastDays(9), teeth: lastDays(3), dressed: ["2026-11-01"] },
      steady: { breakfast: { level: 2, doneInARow: 1, smallerInARow: 0 } },
      skips: { "go-to-bathroom": 3 },
    });
    noDigits(todaySentences(s, tasks, DAY, "Sam"));
  });
});

describe("learnSentences", () => {
  it("says learning hasn't started yet", () => {
    expect(learnSentences(topics, {}, {}, "Sam")).toEqual(["Sam hasn't started learning yet."]);
    expect(learnSentences(topics, {}, {})).toEqual(["They haven't started learning yet."]);
  });

  it("names what feels familiar, what's growing, and what's next", () => {
    const lines = learnSentences(topics, { "animal-names": 0.8, "sun-and-rain": 0.75, clouds: 0.3 }, {}, "Sam");
    expect(lines).toEqual([
      "Sam knows animal names, and sun and rain well.",
      "Sam is getting to know clouds.",
      "Next up is where animals live.",
    ]);
  });

  it("mentions the format that seems to suit them, once there's a signal", () => {
    expect(learnSentences(topics, { clouds: 0.3 }, { story: 1 }, "Sam")).not.toContainEqual(expect.stringContaining("seems to like"));
    expect(learnSentences(topics, { clouds: 0.3 }, { picture: 4, story: 1 }, "Sam")).toContain("Sam seems to like learning through pictures in words best.");
    expect(learnSentences(topics, { clouds: 0.3 }, { listen: 3 })).toContain("They seem to like learning through listening along best.");
  });

  it("never contains a number, even for numbers topics", () => {
    noDigits(learnSentences(topics, { "counting-to-10": 0.9, "counting-to-100": 0.4 }, { game: 9 }, "Sam"));
  });
});

describe("timeInWords", () => {
  it.each([
    [540, "nine in the morning"],
    [630, "half past ten in the morning"],
    [615, "quarter past ten in the morning"],
    [705, "quarter to noon"],
    [720, "noon"],
    [885, "quarter to three in the afternoon"],
    [1020, "five in the evening"],
    [0, "midnight"],
    [1320, "ten at night"],
  ])("%i minutes is %s", (minutes, words) => {
    expect(timeInWords(minutes)).toBe(words);
  });
});

describe("checkinSentence", () => {
  it("lists planned times in words", () => {
    const times = scheduleCheckins({
      caregiverFree: [{ start: 600, end: 720 }],
      personRoutine: [{ start: 480, end: 1200 }],
      minGap: 120,
      maxPerDay: 2,
    });
    expect(checkinSentence(times)).toBe("Check-ins could be at ten in the morning and noon.");
  });

  it("says plainly when no time fits", () => {
    expect(checkinSentence([])).toBe("No time fits both windows yet. A longer window or a shorter gap would help.");
  });
});

describe("planLesson with a chosen format", () => {
  it("uses the format chosen in settings when the topic offers it", () => {
    expect(planLesson(topics, {}, {}, undefined, "listen")?.format).toBe("listen");
  });

  it("falls back to the leaning when the topic doesn't offer it", () => {
    expect(planLesson(topics, { "animal-names": 0.9, "counting-to-10": 0.9 }, {}, undefined, "game")?.format).toBe("story");
  });
});
