import { afterGood, afterHard, isComfortable, lessonLevel } from "./mastery";
import { readyTopics, recommend, relatedToOffer, type FormatCounts, type Mastery } from "./recommend";
import type { Format, Level, Topic } from "./types";

/*
 * The Learn rules, in plain order. Hidden knowing (mastery) changes only here, and
 * only from what the person did. Nothing in this file is ever shown as a number.
 */

/** A getting-to-know-you activity that felt familiar marks its topic as known, just past comfortable. */
export const FAMILIAR = 0.75;

export function afterWarmup(m: Mastery, topicId: string, familiar: boolean): Mastery {
  return familiar ? { ...m, [topicId]: Math.max(m[topicId] ?? 0, FAMILIAR) } : m;
}

export type LessonPlan = { topicId: string; level: Level; format: Format };

/**
 * Today's lesson: the top recommended topic (or one the person said yes to), at the
 * level its hidden knowing suggests, in the format the person leans toward (or the
 * one they chose in settings, when the topic offers it). Undefined when every topic is comfortable.
 */
export function planLesson(
  topics: readonly Topic[],
  m: Mastery,
  counts: FormatCounts,
  chosenTopic?: string,
  preferFormat?: Format,
): LessonPlan | undefined {
  const options = recommend(topics, m, counts);
  const pick = options.find((o) => o.topic.id === chosenTopic) ?? options[0];
  if (!pick) return undefined;
  const format = preferFormat && pick.topic.formats.includes(preferFormat) ? preferFormat : pick.format;
  return { topicId: pick.topic.id, level: lessonLevel(m[pick.topic.id] ?? 0), format };
}

/** "A different way to learn": the topic's next format after this one, round in a circle. */
export function nextFormat(topic: Topic, current: Format): Format {
  return topic.formats[(topic.formats.indexOf(current) + 1) % topic.formats.length];
}

export type CheckAnswer = "fits" | "other" | "skipped";

/**
 * How a lesson went, as hidden-knowing moments. A check that fits is a good moment;
 * one that doesn't is a hard moment; a skipped check is neither. Finishing a lesson
 * without trying any check still counts as one good moment: they stayed with it.
 */
export function lessonMoments(answers: readonly CheckAnswer[]): ("good" | "hard")[] {
  const moments = answers.filter((a) => a !== "skipped").map((a) => (a === "fits" ? "good" : "hard"));
  return moments.length > 0 ? moments : ["good"];
}

export function afterLesson(m: Mastery, topicId: string, moments: readonly ("good" | "hard")[]): Mastery {
  const known = moments.reduce((v, moment) => (moment === "good" ? afterGood(v) : afterHard(v)), m[topicId] ?? 0);
  return { ...m, [topicId]: known };
}

/**
 * Opening doors: when a lesson makes its topic comfortable, offer one new place to go,
 * like "Since you know animal names well, want to see where animals live?".
 * First a topic that this one unlocked, else a related topic it leads to. Only topics
 * that are ready now, so the offer can always start straight away.
 */
export function openedDoor(
  topics: readonly Topic[],
  before: Mastery,
  after: Mastery,
  topicId: string,
): { topic: Topic; from: Topic } | undefined {
  const from = topics.find((t) => t.id === topicId);
  if (!from || isComfortable(before[topicId] ?? 0) || !isComfortable(after[topicId] ?? 0)) return undefined;

  const wasReady = new Set(readyTopics(topics, before).map((t) => t.id));
  const readyNow = readyTopics(topics, after);
  const unlocked = readyNow.find((t) => !wasReady.has(t.id) && t.needs.includes(topicId));
  if (unlocked) return { topic: unlocked, from };

  const readyIds = new Set(readyNow.map((t) => t.id));
  const related = relatedToOffer(topics, after).find((o) => o.from.id === topicId && readyIds.has(o.topic.id));
  return related && { topic: related.topic, from };
}
