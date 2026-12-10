import { describe, expect, it } from "vitest";
import { tasks } from "@/data";
import { MOMENTS } from "@/data/story";
import { FRESH_STORY, due, levelChange, markSeen, milestone, momentAfter, answerCheckIn, noteCheckIn, openBranch, shownToday } from "@/lib/engine/story";
import { act, openToday } from "@/lib/engine/today";

const DAY = "2026-11-29";
const breakfast = tasks.filter((t) => t.id === "breakfast");

describe("story setting", () => {
  it("On shows every moment, Light only chapters, Off nothing", () => {
    expect(due(FRESH_STORY, "smaller", DAY, "on")).toBe(true);
    expect(due(FRESH_STORY, "smaller", DAY, "light")).toBe(false);
    expect(due(FRESH_STORY, "chapter-1", DAY, "light")).toBe(true);
    expect(due(FRESH_STORY, "chapter-1", DAY, "off")).toBe(false);
  });

  it("shows a chapter once ever and a moment at most once a day", () => {
    const log = markSeen(markSeen(FRESH_STORY, "chapter-1", DAY), "smaller", DAY);
    expect(due(log, "chapter-1", "2026-12-25", "on")).toBe(false);
    expect(due(log, "smaller", DAY, "on")).toBe(false);
    expect(due(log, "smaller", "2026-11-30", "on")).toBe(true);
  });
});

describe("moments on Today", () => {
  const s = openToday(undefined, breakfast, DAY);
  it("finishing the first step of a job", () => {
    expect(momentAfter(s, act(s, "done", breakfast, DAY), "done")).toBe("first-step");
  });
  it("nothing for a later step", () => {
    const s1 = act(s, "done", breakfast, DAY);
    expect(momentAfter(s1, act(s1, "done", breakfast, DAY), "done")).toBeUndefined();
  });
  it("finishing a job", () => {
    let prev = s;
    let next = s;
    while (next.current) [prev, next] = [next, act(next, "done", breakfast, DAY)];
    expect(momentAfter(prev, next, "done")).toBe("job-done");
  });
  it("making a step smaller", () => {
    expect(momentAfter(s, act(s, "smaller", breakfast, DAY), "smaller")).toBe("smaller");
  });
});

describe("level changes", () => {
  const at = (level: number) => ({ ...openToday(undefined, breakfast, DAY), mvt: { breakfast: { level, streak: 0, misses: 0 } } }) as never;
  it("the first level up is Chapter 2; later ones are a plain level up", () => {
    const log = { ...FRESH_STORY, levels: { breakfast: 1 } };
    expect(levelChange(log, at(2)).moment).toBe("chapter-2");
    expect(levelChange(markSeen(log, "chapter-2", DAY), at(2)).moment).toBe("level-up");
  });
  it("a level down is a kind reset, never shown as a loss", () => {
    expect(levelChange({ ...FRESH_STORY, levels: { breakfast: 2 } }, at(1)).moment).toBe("kind-reset");
    expect(MOMENTS["kind-reset"].line).not.toMatch(/lost|miss|fail|broke/i);
  });
  it("a task seen for the first time is no change", () => {
    expect(levelChange(FRESH_STORY, at(2))).toEqual({ moment: undefined, levels: { breakfast: 2 } });
  });
});

describe("story copy", () => {
  it("is plain words: no scores, no 'wrong'", () => {
    for (const m of Object.values(MOMENTS)) expect(`${m.line} ${m.narration} ${m.easy}`).not.toMatch(/\d|wrong|score|points/i);
  });
});

describe("helper check-ins in the story log", () => {
  const day = "2026-12-09";
  it("a check-in puts the helper moment on screen and remembers when it showed today", () => {
    const log = noteCheckIn(FRESH_STORY, day, 600);
    expect(log.showing).toBe("helper");
    expect(log.checkins).toEqual({ day, shown: [600] });
    expect(noteCheckIn(log, day, 960).checkins).toEqual({ day, shown: [600, 960] });
  });
  it("a new day starts a fresh count", () => {
    const log = noteCheckIn(noteCheckIn(FRESH_STORY, "2026-12-08", 600), day, 610);
    expect(log.checkins).toEqual({ day, shown: [610] });
  });
  it("shownToday is empty on a new day", () => {
    expect(shownToday(noteCheckIn(FRESH_STORY, "2026-12-08", 600), day)).toEqual([]);
    expect(shownToday(noteCheckIn(FRESH_STORY, day, 600), day)).toEqual([600]);
  });
  it("an answer closes the moment and is kept for today", () => {
    const log = answerCheckIn(noteCheckIn(FRESH_STORY, day, 600), "wave");
    expect(log.showing).toBeUndefined();
    expect(log.checkins).toEqual({ day, shown: [600], answer: "wave" });
  });
});

describe("chapters by finished small things (DESIGN.md 7.5)", () => {
  it("the Storm at 20, Owl's letter at 35, First Flight at 50", () => {
    expect(milestone(FRESH_STORY, 19, false)).toBeUndefined();
    expect(milestone(FRESH_STORY, 20, false)).toBe("chapter-4");
    const stormSeen = markSeen(FRESH_STORY, "chapter-4", DAY);
    expect(milestone(stormSeen, 34, false)).toBeUndefined();
    expect(milestone(stormSeen, 35, false)).toBe("chapter-5");
    const letterSeen = markSeen(stormSeen, "chapter-5", DAY);
    expect(milestone(letterSeen, 49, false)).toBeUndefined();
    expect(milestone(letterSeen, 50, false)).toBe("chapter-6");
    expect(milestone(markSeen(letterSeen, "chapter-6", DAY), 500, true)).toBe("sparrow-visit");
  });

  it("after the finale a neighbour returns every 15 steps: Sparrow 50, Heron 65, Magpie 80", () => {
    const chaptersSeen = ["chapter-4", "chapter-5", "chapter-6"].reduce((l, id) => markSeen(l, id as "chapter-4", DAY), FRESH_STORY);
    expect(milestone(chaptersSeen, 49, true)).toBeUndefined();
    expect(milestone(chaptersSeen, 50, false)).toBe("sparrow-visit");
    const sparrow = markSeen(chaptersSeen, "sparrow-visit", DAY);
    expect(milestone(sparrow, 64, false)).toBeUndefined();
    expect(milestone(sparrow, 65, false)).toBe("heron-visit");
    const heron = markSeen(sparrow, "heron-visit", DAY);
    expect(milestone(heron, 79, false)).toBeUndefined();
    expect(milestone(heron, 80, false)).toBe("magpie-visit");
    expect(milestone(markSeen(heron, "magpie-visit", DAY), 500, false)).toBeUndefined();
  });

  it("at 50 First Flight comes first and Sparrow the time after", () => {
    const log = markSeen(markSeen(FRESH_STORY, "chapter-4", DAY), "chapter-5", DAY);
    expect(milestone(log, 50, false)).toBe("chapter-6");
    expect(milestone(markSeen(log, "chapter-6", DAY), 50, false)).toBe("sparrow-visit");
  });

  it("a visit is not a chapter: On shows it, Light and Off do not", () => {
    expect(due(FRESH_STORY, "heron-visit", DAY, "on")).toBe(true);
    expect(due(FRESH_STORY, "heron-visit", DAY, "light")).toBe(false);
    expect(due(FRESH_STORY, "heron-visit", DAY, "off")).toBe(false);
  });

  it("the finale comes at 40 once a learning path has started", () => {
    const log = markSeen(markSeen(FRESH_STORY, "chapter-4", DAY), "chapter-5", DAY);
    expect(milestone(log, 40, false)).toBeUndefined();
    expect(milestone(log, 40, true)).toBe("chapter-6");
  });

  it("a big jump plays the chapters one at a time, in story order", () => {
    expect(milestone(FRESH_STORY, 60, true)).toBe("chapter-4");
  });

  it("chapters show in Light, not in Off, and the Storm is the only worried Wren", () => {
    expect(due(FRESH_STORY, "chapter-4", DAY, "light")).toBe(true);
    expect(due(FRESH_STORY, "chapter-6", DAY, "off")).toBe(false);
    const worried = Object.values(MOMENTS).filter((m) => m.mood === "worried").map((m) => m.id);
    expect(worried).toEqual(["chapter-4"]);
  });
});

describe("a new branch: a subject opened for the first time", () => {
  it("the first subject is Chapter 3's branch: remembered, no moment", () => {
    const log = openBranch(FRESH_STORY, "numbers", DAY, "on");
    expect(log.branches).toEqual(["numbers"]);
    expect(log.showing).toBeUndefined();
  });

  it("a second subject brings the moment; opening it again changes nothing", () => {
    const one = openBranch(FRESH_STORY, "numbers", DAY, "on");
    const two = openBranch(one, "english", DAY, "on");
    expect(two.showing).toBe("new-branch");
    expect(two.branches).toEqual(["numbers", "english"]);
    expect(openBranch(two, "english", DAY, "on")).toBe(two);
  });

  it("at most once a day, never over another moment, and not in Light or Off", () => {
    const two = openBranch(openBranch(FRESH_STORY, "a", DAY, "on"), "b", DAY, "on");
    const closed = { ...two, showing: undefined };
    expect(openBranch(closed, "c", DAY, "on").showing).toBeUndefined();
    expect(openBranch(closed, "c", "2026-03-02", "on").showing).toBe("new-branch");
    expect(openBranch({ ...closed, showing: "chapter-4" }, "c", "2026-03-02", "on").showing).toBe("chapter-4");
    const one = openBranch(FRESH_STORY, "a", DAY, "light");
    expect(openBranch(one, "b", DAY, "light").showing).toBeUndefined();
    expect(openBranch(one, "b", DAY, "off").branches).toEqual(["a", "b"]);
  });
});
