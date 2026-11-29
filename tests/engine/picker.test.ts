import { describe, expect, it } from "vitest";
import { EVEN_WEIGHTS } from "@/lib/engine/ease";
import { RECENT_START_BONUS, pickNext, type Candidate } from "@/lib/engine/picker";

function candidate(taskId: string, id: string, vague: number, sensory = 0): Candidate {
  return { taskId, step: { id, label: id, alt: id, ease: { vague, physical: 0, novel: 0, sensory } } };
}

describe("pickNext", () => {
  it("returns undefined when nothing is ready", () => {
    expect(pickNext([])).toBeUndefined();
  });

  it("picks the easiest step", () => {
    const pick = pickNext([candidate("t", "hard", 4), candidate("t", "easy", 1)]);
    expect(pick?.step.id).toBe("easy");
  });

  it("prefers a task the person recently started", () => {
    const pick = pickNext([candidate("new", "a", 2), candidate("started", "b", 4)], {
      recentlyStarted: new Set(["started"]),
    });
    expect(pick?.step.id).toBe("b");
  });

  it("still picks a much easier step over a recent task", () => {
    const pick = pickNext([candidate("new", "a", 0), candidate("started", "b", RECENT_START_BONUS + 2)], {
      recentlyStarted: new Set(["started"]),
    });
    expect(pick?.step.id).toBe("a");
  });

  it("breaks a tie in favour of the easiest step", () => {
    // Both cost 2 to start: "a" is truly 2, "b" is 5 with a 3 head start.
    const pick = pickNext([candidate("started", "b", 5), candidate("new", "a", 2)], {
      recentlyStarted: new Set(["started"]),
    });
    expect(pick?.step.id).toBe("a");
  });

  it("keeps list order when steps are equally easy", () => {
    expect(pickNext([candidate("t", "first", 1), candidate("t", "second", 1)])?.step.id).toBe("first");
  });

  it("uses the person's weights", () => {
    const loud = candidate("t", "loud", 0, 3);
    const vague = candidate("t", "vague", 2);
    expect(pickNext([loud, vague])?.step.id).toBe("vague");
    expect(pickNext([loud, vague], { weights: { ...EVEN_WEIGHTS, sensory: 0 } })?.step.id).toBe("loud");
  });

  it("leaves out the task the person said not now to", () => {
    const pick = pickNext([candidate("breakfast", "a", 0), candidate("teeth", "b", 3)], { notNowTask: "breakfast" });
    expect(pick?.taskId).toBe("teeth");
  });

  it("returns undefined when not now leaves nothing", () => {
    expect(pickNext([candidate("breakfast", "a", 0)], { notNowTask: "breakfast" })).toBeUndefined();
  });
});
