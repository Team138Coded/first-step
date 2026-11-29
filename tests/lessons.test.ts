import { describe, expect, it } from "vitest";
import { topics, warmup } from "@/data";
import { FALLBACK_FORMATS, fallbackLesson } from "@/data/lessons";
import { isLesson } from "@/lib/lesson";

// DESIGN.md voice: no exclamation marks, no "please", "simply" or "just", no ampersands,
// and nothing that sounds like marking ("correct", "wrong", "test", "score").
const BANNED = /!|\bplease\b|\bsimply\b|\bjust\b|&|\bcorrect\b|\bwrong\b|\btest\b|\bscore\b/i;

const strings = (v: unknown): string[] =>
  typeof v === "string" ? [v] : typeof v === "object" && v !== null ? Object.values(v).flatMap(strings) : [];

describe.each(topics.map((t) => t.id))("fallback lessons for %s", (topicId) => {
  it.each([1, 2] as const)("level %i has a valid lesson in every hand-written format", (level) => {
    for (const format of FALLBACK_FORMATS) {
      const found = fallbackLesson(topicId, level, format);
      expect(found, `${topicId} ${level} ${format}`).toBeDefined();
      expect(isLesson(found!.lesson), `${topicId} ${level} ${format}`).toBe(true);
      expect(found).toMatchObject({ level, format });
    }
  });

  it("speaks in the DESIGN.md voice", () => {
    for (const level of [1, 2] as const) {
      for (const format of FALLBACK_FORMATS) {
        for (const s of strings(fallbackLesson(topicId, level, format)!.lesson)) expect(s).not.toMatch(BANNED);
      }
    }
  });

  it("tells each idea differently in each format", () => {
    const [story, listen, picture] = FALLBACK_FORMATS.map((f) => fallbackLesson(topicId, 1, f)!.lesson.ideas[0].text);
    expect(new Set([story, listen, picture]).size).toBe(3);
  });
});

describe("fallbackLesson", () => {
  it("uses level 2 for level 3, which only Claude writes", () => {
    expect(fallbackLesson("clouds", 3, "story")).toMatchObject({ level: 2, format: "story" });
  });

  it("uses a story for the game format, which only Claude writes", () => {
    expect(fallbackLesson("counting-to-10", 1, "game")).toMatchObject({ level: 1, format: "story" });
  });

  it("returns undefined for an unknown topic", () => {
    expect(fallbackLesson("ghost", 1, "story")).toBeUndefined();
  });
});

describe("getting to know you", () => {
  it("has one gentle question per subject, each pointing at a real topic", () => {
    const subjects = warmup.map((w) => topics.find((t) => t.id === w.topicId)?.subject);
    expect(new Set(subjects)).toEqual(new Set(["animals", "numbers", "weather"]));
    for (const w of warmup) {
      expect(w.options.length).toBeGreaterThanOrEqual(2);
      expect(w.answer).toBeLessThan(w.options.length);
      for (const s of strings(w)) expect(s).not.toMatch(BANNED);
    }
  });
});

describe("isLesson", () => {
  const good = fallbackLesson("clouds", 1, "story")!.lesson;

  it("rejects anything that isn't exactly four ideas", () => {
    expect(isLesson({ ideas: good.ideas.slice(0, 3) })).toBe(false);
    expect(isLesson({ ideas: [...good.ideas, good.ideas[0]] })).toBe(false);
    expect(isLesson(null)).toBe(false);
    expect(isLesson("four ideas")).toBe(false);
  });

  it("rejects a check whose answer points nowhere", () => {
    const bad = structuredClone(good);
    bad.ideas[0].check.answer = 5;
    expect(isLesson(bad)).toBe(false);
  });

  it("rejects text that is too long for one stone", () => {
    const bad = structuredClone(good);
    bad.ideas[1].text = "a".repeat(400);
    expect(isLesson(bad)).toBe(false);
  });

  it("rejects empty strings", () => {
    const bad = structuredClone(good);
    bad.ideas[2].simpler = "   ";
    expect(isLesson(bad)).toBe(false);
  });
});
