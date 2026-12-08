import { describe, expect, it } from "vitest";
import { tasks, topics } from "@/data";
import { demoFrames } from "@/lib/engine/demo";
import { isComfortable } from "@/lib/engine/mastery";
import { pathStones } from "@/lib/engine/path";

const frames = demoFrames(tasks, topics);
const marked = (mark: string) => frames.findIndex((f) => f.marks.includes(mark as never));

describe("demoFrames", () => {
  it("is short enough to watch in two minutes", () => {
    expect(frames.length).toBeGreaterThanOrEqual(8);
    expect(frames.length).toBeLessThanOrEqual(14);
  });

  it("shows a skipped step coming back smaller", () => {
    const i = marked("smaller");
    expect(i).toBeGreaterThan(0);
    expect(frames[i].step).toBe("Stand up");
  });

  it("shows the starting point rising after three days in a row, then a later start", () => {
    const i = marked("rise");
    expect(i).toBeGreaterThan(marked("smaller"));
    expect(frames[i + 1].line).toContain('"Open the fridge"');
  });

  it("shows a subject becoming comfortable", () => {
    const i = marked("comfortable");
    expect(isComfortable(frames[i].mastery["animal-names"])).toBe(true);
    expect(isComfortable(frames[i - 1].mastery["animal-names"] ?? 0)).toBe(false);
  });

  it("shows a new subject appearing on the path", () => {
    const i = marked("newSubject");
    expect(i).toBeGreaterThan(marked("comfortable"));
    const before = pathStones(topics, frames[0].mastery).map((s) => s.topic.id);
    const after = pathStones(topics, frames[i].mastery).map((s) => s.topic.id);
    expect(after).toContain("where-animals-live");
    expect(before).not.toContain("where-animals-live");
  });

  it("shows a missed stretch starting smaller, without blame", () => {
    const i = marked("drop");
    expect(frames[i].line).toContain('"Walk to the kitchen"');
    expect(frames[i].line).toMatch(/No guilt/);
  });

  it("narrates every frame in one short, quiet line with no scores", () => {
    for (const f of frames) {
      expect(f.line.length).toBeLessThan(160);
      expect(f.line).not.toMatch(/!|\bscore[sd]?\b(?! anywhere)|\bpoints?\b|\d+\s*%|\bfailed\b|\bmissed\b|\bwrong\b/i);
    }
  });

  it("uses the name it is given", () => {
    expect(demoFrames(tasks, topics, "Ada")[0].line).toContain("Ada");
  });
});
