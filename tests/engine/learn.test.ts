import { describe, expect, it } from "vitest";
import { topics } from "@/data";
import {
  FAMILIAR,
  afterLesson,
  afterWarmup,
  lessonMoments,
  nextFormat,
  openedDoor,
  planLesson,
} from "@/lib/engine/learn";
import { isComfortable } from "@/lib/engine/mastery";

const byId = (id: string) => topics.find((t) => t.id === id)!;

describe("getting to know you", () => {
  it("marks a familiar topic as comfortable", () => {
    const m = afterWarmup({}, "animal-names", true);
    expect(m["animal-names"]).toBe(FAMILIAR);
    expect(isComfortable(m["animal-names"])).toBe(true);
  });

  it("leaves an unfamiliar topic alone, with no penalty", () => {
    expect(afterWarmup({ clouds: 0.4 }, "clouds", false)).toEqual({ clouds: 0.4 });
  });

  it("never lowers a topic that was already further along", () => {
    expect(afterWarmup({ clouds: 0.9 }, "clouds", true).clouds).toBe(0.9);
  });
});

describe("planLesson", () => {
  it("starts an unknown learner on an easy topic at level 1", () => {
    expect(planLesson(topics, {}, {})).toEqual({ topicId: "animal-names", level: 1, format: "story" });
  });

  it("goes deeper as hidden knowing grows", () => {
    expect(planLesson(topics, { "animal-names": 0.4 }, {})?.level).toBe(2);
    expect(planLesson(topics, { "animal-names": 0.6 }, {})?.level).toBe(3);
  });

  it("offers the format the person leans toward", () => {
    expect(planLesson(topics, {}, { picture: 3 })?.format).toBe("picture");
  });

  it("takes a topic the person said yes to, when it is ready", () => {
    expect(planLesson(topics, {}, {}, "clouds")?.topicId).toBe("clouds");
  });

  it("ignores a chosen topic that isn't ready yet", () => {
    expect(planLesson(topics, {}, {}, "food-chains")?.topicId).toBe("animal-names");
  });

  it("returns nothing when every topic is comfortable", () => {
    expect(planLesson(topics, Object.fromEntries(topics.map((t) => [t.id, 1])), {})).toBeUndefined();
  });
});

describe("nextFormat", () => {
  it("goes round the topic's formats in a circle", () => {
    expect(nextFormat(byId("clouds"), "story")).toBe("listen");
    expect(nextFormat(byId("clouds"), "picture")).toBe("story");
    expect(nextFormat(byId("counting-to-10"), "picture")).toBe("game");
  });
});

describe("after a lesson", () => {
  it("turns checks into moments: fits is good, other is hard, skipped is neither", () => {
    expect(lessonMoments(["fits", "other", "skipped", "fits"])).toEqual(["good", "hard", "good"]);
  });

  it("counts a finished lesson with no checks tried as one good moment", () => {
    expect(lessonMoments(["skipped", "skipped"])).toEqual(["good"]);
    expect(lessonMoments([])).toEqual(["good"]);
  });

  it("moves hidden knowing with each moment, using the mastery rules", () => {
    expect(afterLesson({}, "clouds", ["good"]).clouds).toBe(0.25);
    expect(afterLesson({ clouds: 0.5 }, "clouds", ["hard"]).clouds).toBeCloseTo(0.425);
  });

  it("four good lessons' worth of moments makes a new topic comfortable", () => {
    const m = afterLesson({}, "clouds", ["good", "good", "good", "good", "good"]);
    expect(isComfortable(m.clouds)).toBe(true);
  });
});

describe("openedDoor", () => {
  it("offers a topic that this one unlocked", () => {
    const door = openedDoor(topics, { "animal-names": 0.6 }, { "animal-names": 0.75 }, "animal-names");
    expect(door?.from.id).toBe("animal-names");
    expect(door?.topic.id).toBe("where-animals-live");
  });

  it("offers a related topic when nothing new was unlocked", () => {
    const before = { "animal-names": 0.8, "where-animals-live": 0.8, habitats: 0.6 };
    const door = openedDoor(topics, before, { ...before, habitats: 0.75 }, "habitats");
    expect(door?.topic.id).toBe("seasons");
  });

  it("offers nothing until the topic becomes comfortable", () => {
    expect(openedDoor(topics, {}, { clouds: 0.4 }, "clouds")).toBeUndefined();
  });

  it("offers nothing for a topic that was already comfortable", () => {
    expect(openedDoor(topics, { clouds: 0.8 }, { clouds: 0.85 }, "clouds")).toBeUndefined();
  });

  it("offers nothing for an unknown topic", () => {
    expect(openedDoor(topics, {}, { ghost: 1 }, "ghost")).toBeUndefined();
  });
});
