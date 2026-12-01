import { planLesson } from "./learn";
import { isComfortable } from "./mastery";
import { readyTopics, relatedToOffer, type FormatCounts, type Mastery } from "./recommend";
import type { Topic } from "./types";

/*
 * Your path: which subjects show as stepping stones, and in what state. The path only
 * holds what the person knows, what they're growing, and what's open to them next,
 * so it grows as topics become comfortable. Locked topics stay out of sight.
 */

export type PathState = "comfortable" | "growing" | "next";

export type PathStone = {
  topic: Topic;
  state: PathState;
  now: boolean; // the topic of the next lesson: the one with the indigo tab
  ready: boolean; // its prerequisites are comfortable, so a lesson can start now
  waitingOn: Topic[]; // prerequisites that aren't comfortable yet
};

/**
 * The stones, in walking order: comfortable first, then growing, then next. Next holds
 * ready topics and related topics offered from comfortable ones, even if not ready.
 */
export function pathStones(topics: readonly Topic[], m: Mastery, counts: FormatCounts = {}): PathStone[] {
  const known = (t: Topic) => m[t.id] ?? 0;
  const ready = new Set(readyTopics(topics, m).map((t) => t.id));
  const offered = new Set(relatedToOffer(topics, m).map((o) => o.topic.id));
  const nowId = planLesson(topics, m, counts)?.topicId;

  const stateOf = (t: Topic): PathState | undefined => {
    if (isComfortable(known(t))) return "comfortable";
    if (known(t) > 0) return "growing";
    if (ready.has(t.id) || offered.has(t.id)) return "next";
    return undefined; // locked and not offered: not on the path yet
  };

  const order: PathState[] = ["comfortable", "growing", "next"];
  return topics
    .map((topic) => ({ topic, state: stateOf(topic) }))
    .filter((s): s is { topic: Topic; state: PathState } => s.state !== undefined)
    .sort((a, b) => order.indexOf(a.state) - order.indexOf(b.state))
    .map(({ topic, state }) => ({
      topic,
      state,
      now: topic.id === nowId,
      ready: ready.has(topic.id),
      waitingOn: topic.needs
        .filter((id) => !isComfortable(m[id] ?? 0))
        .map((id) => topics.find((t) => t.id === id))
        .filter((t): t is Topic => t !== undefined),
    }));
}

/** How a piece reads aloud and to screen readers: "Animals, comfortable". */
export function stoneLabel(stone: PathStone): string {
  if (stone.now) return `${stone.topic.name}, ${stone.state === "growing" ? "growing now" : "up next"}`;
  if (stone.state === "next") return `${stone.topic.name}, next when you're ready`;
  return `${stone.topic.name}, ${stone.state}`;
}
