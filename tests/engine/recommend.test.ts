import { describe, expect, it } from "vitest";
import { noteFormat, preferredFormat, readyTopics, recommend, relatedToOffer } from "@/lib/engine/recommend";
import type { Topic } from "@/lib/engine/types";
import { topics } from "@/data";

const ids = (list: { id: string }[]) => list.map((t) => t.id);
const topicIds = (list: { topic: Topic }[]) => list.map((r) => r.topic.id);

/** A plain test topic: difficulty 1, story only, no prerequisites. */
function topic(id: string, related: string[]): Topic {
  return { id, name: id, subject: "test", needs: [], related, difficulty: 1, formats: ["story"] };
}

describe("readyTopics", () => {
  it("starts with the topics that have no prerequisites", () => {
    expect(ids(readyTopics(topics, {}))).toEqual(["animal-names", "counting-to-10", "sun-and-rain", "clouds", "seasons"]);
  });

  it("opens a topic once every prerequisite reaches 0.7", () => {
    expect(ids(readyTopics(topics, { "counting-to-10": 0.69 }))).not.toContain("adding-small-numbers");
    expect(ids(readyTopics(topics, { "counting-to-10": 0.7 }))).toContain("adding-small-numbers");
  });

  it("needs all prerequisites, not just one", () => {
    const ready = ids(readyTopics(topics, { "counting-to-10": 0.9, "counting-to-100": 0.9 }));
    expect(ready).not.toContain("money-basics");
  });

  it("stops offering comfortable topics", () => {
    expect(ids(readyTopics(topics, { clouds: 0.8 }))).not.toContain("clouds");
  });

  it("returns an empty set when everything is comfortable", () => {
    const all = Object.fromEntries(topics.map((t) => [t.id, 1]));
    expect(readyTopics(topics, all)).toEqual([]);
    expect(recommend(topics, all)).toEqual([]);
  });

  it("returns an empty set when the topic list is empty", () => {
    expect(recommend([], {})).toEqual([]);
  });
});

describe("format preference", () => {
  it("counts finishing twice as much as choosing", () => {
    expect(noteFormat(noteFormat({}, "story", false), "story", true)).toEqual({ story: 3 });
  });

  it("offers the format the person leans toward, if the topic has it", () => {
    expect(preferredFormat({ listen: 1, game: 4 }, ["story", "listen", "game"])).toBe("game");
    expect(preferredFormat({ listen: 1, game: 4 }, ["story", "listen"])).toBe("listen");
  });

  it("falls back to the topic's first format with no signal", () => {
    expect(preferredFormat({}, ["story", "listen"])).toBe("story");
  });
});

describe("recommend", () => {
  it("prefers easy topics when nothing is known yet", () => {
    const top = topicIds(recommend(topics, {})).slice(0, 4);
    expect(top).toEqual(["animal-names", "counting-to-10", "sun-and-rain", "clouds"]);
  });

  it("puts topics in a liked format first", () => {
    const first = recommend(topics, { clouds: 0.9 }, { game: 6 })[0];
    expect(first).toEqual({ topic: expect.objectContaining({ id: "animal-names" }), format: "game" });
  });

  it("leans toward topics close to what the person knows", () => {
    const small: Topic[] = [
      topic("known", []),
      topic("far", []),
      topic("near", ["known"]),
    ];
    expect(topicIds(recommend(small, { known: 0.9 }))).toEqual(["near", "far"]);
  });

  it("puts lower difficulty first when everything else is equal", () => {
    const order = topicIds(recommend(topics, {}));
    expect(order.indexOf("clouds")).toBeLessThan(order.indexOf("seasons"));
  });
});

describe("relatedToOffer", () => {
  it("offers nothing when no topic is comfortable yet", () => {
    expect(relatedToOffer(topics, {})).toEqual([]);
  });

  it("follows related links one and two steps out", () => {
    const offers = relatedToOffer(topics, { habitats: 0.8 });
    expect(offers.map((o) => [o.topic.id, o.from.id])).toEqual([
      ["seasons", "habitats"],
      ["telling-time", "habitats"],
    ]);
  });

  it("stops at two steps", () => {
    const chain = [topic("a", ["b"]), topic("b", ["a", "c"]), topic("c", ["b", "d"]), topic("d", ["c"])];
    expect(relatedToOffer(chain, { a: 1 }).map((o) => o.topic.id)).toEqual(["b", "c"]);
  });

  it("follows links in either direction", () => {
    const oneWay = [topic("a", []), topic("b", ["a"])];
    expect(relatedToOffer(oneWay, { a: 1 }).map((o) => o.topic.id)).toEqual(["b"]);
  });

  it("does not offer topics that are already comfortable", () => {
    const offers = relatedToOffer(topics, { habitats: 0.8, seasons: 0.8 });
    expect(offers.map((o) => o.topic.id)).toEqual(["telling-time"]);
  });
});
