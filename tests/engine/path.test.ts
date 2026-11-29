import { describe, expect, it } from "vitest";
import { topics } from "@/data";
import { afterLesson } from "@/lib/engine/learn";
import { pathStones, stoneLabel } from "@/lib/engine/path";

const ids = (m: Record<string, number>) => pathStones(topics, m).map((s) => s.topic.id);
const stoneFor = (m: Record<string, number>, id: string) => pathStones(topics, m).find((s) => s.topic.id === id);

describe("pathStones", () => {
  it("starts with only the topics that are open now, all next", () => {
    const stones = pathStones(topics, {});
    expect(stones.map((s) => s.topic.id)).toEqual(["animal-names", "counting-to-10", "sun-and-rain", "clouds", "seasons"]);
    expect(stones.every((s) => s.state === "next" && s.ready)).toBe(true);
  });

  it("marks exactly one stone as now: the next lesson's topic", () => {
    const now = pathStones(topics, {}).filter((s) => s.now);
    expect(now.map((s) => s.topic.id)).toEqual(["animal-names"]);
  });

  it("grows when a topic becomes comfortable: its doors appear", () => {
    const before = ids({});
    const after = ids({ "animal-names": 0.75 });
    expect(after.length).toBeGreaterThan(before.length);
    expect(after).toEqual(expect.arrayContaining(["where-animals-live", "what-animals-eat"]));
    expect(stoneFor({ "animal-names": 0.75 }, "animal-names")?.state).toBe("comfortable");
  });

  it("shows started topics as growing", () => {
    expect(stoneFor({ clouds: 0.4 }, "clouds")?.state).toBe("growing");
  });

  it("shows related topics offered from comfortable ones, even before they're ready", () => {
    const m = { "animal-names": 0.8, "where-animals-live": 0.8, habitats: 0.8 };
    const timeStone = stoneFor(m, "telling-time"); // two related steps from habitats
    expect(timeStone).toMatchObject({ state: "next", ready: false });
    expect(timeStone?.waitingOn.map((t) => t.id)).toEqual(["counting-to-100"]);
  });

  it("keeps locked topics off the path", () => {
    expect(ids({})).not.toContain("food-chains");
    expect(ids({})).not.toContain("money-basics");
  });

  it("walks in order: comfortable, then growing, then next", () => {
    const states = pathStones(topics, { "animal-names": 0.9, clouds: 0.3 }).map((s) => s.state);
    expect(states).toEqual([...states].sort((a, b) => ["comfortable", "growing", "next"].indexOf(a) - ["comfortable", "growing", "next"].indexOf(b)));
    expect(states[0]).toBe("comfortable");
  });

  it("has no now stone when everything is comfortable", () => {
    const all = Object.fromEntries(topics.map((t) => [t.id, 1]));
    expect(pathStones(topics, all).some((s) => s.now)).toBe(false);
    expect(pathStones(topics, all).every((s) => s.state === "comfortable")).toBe(true);
  });

  it("grows lesson by lesson, using the same rules Learn uses", () => {
    let m = {};
    const sizes = [ids(m).length];
    for (let lesson = 0; lesson < 3; lesson++) {
      m = afterLesson(m, "animal-names", ["good", "good"]);
      sizes.push(ids(m).length);
    }
    expect(sizes.at(-1)).toBeGreaterThan(sizes[0]);
  });
});

describe("stoneLabel", () => {
  it("reads like 'Animals, comfortable'", () => {
    const m = { "animal-names": 0.8, clouds: 0.3 };
    expect(stoneLabel(stoneFor(m, "animal-names")!)).toBe("Animal names, comfortable");
    expect(stoneLabel(stoneFor(m, "sun-and-rain")!)).toBe("Sun and rain, next when you're ready");
  });

  it("names the now stone as growing now once started, up next before", () => {
    expect(stoneLabel(stoneFor({}, "animal-names")!)).toBe("Animal names, up next");
    expect(stoneLabel(stoneFor({ "animal-names": 0.3 }, "animal-names")!)).toBe("Animal names, growing now");
  });
});
