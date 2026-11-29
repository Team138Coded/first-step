import { findReady } from "./graph";
import { isComfortable } from "./mastery";
import type { Format, Topic } from "./types";

/** Hidden knowing per topic id. A topic not in the map hasn't been seen yet (0). */
export type Mastery = Readonly<Record<string, number>>;

/** How often the person has leaned toward each format. */
export type FormatCounts = Partial<Record<Format, number>>;

// How much each part counts when ranking ready topics.
export const FORMAT_WEIGHT = 2;
export const CLOSENESS_WEIGHT = 1;
export const DIFFICULTY_WEIGHT = 1;

/** Related links are followed this many steps out from comfortable topics. */
export const RELATED_STEPS = 2;

function comfortableIds(topics: readonly Topic[], mastery: Mastery): Set<string> {
  return new Set(topics.filter((t) => isComfortable(mastery[t.id] ?? 0)).map((t) => t.id));
}

/** A topic is ready when all its prerequisites are comfortable. Comfortable topics aren't offered again. */
export function readyTopics(topics: readonly Topic[], mastery: Mastery): Topic[] {
  return findReady(topics, comfortableIds(topics, mastery));
}

/** Choosing a format counts once. Finishing a lesson in it counts twice. */
export function noteFormat(counts: FormatCounts, format: Format, finished: boolean): FormatCounts {
  return { ...counts, [format]: (counts[format] ?? 0) + (finished ? 2 : 1) };
}

/** The topic's format the person leans toward most. Ties keep the topic's own order. */
export function preferredFormat(counts: FormatCounts, available: readonly Format[]): Format {
  return available.reduce((best, f) => ((counts[f] ?? 0) > (counts[best] ?? 0) ? f : best));
}

/** How much the person likes this topic's best format, from 0 (no signal yet) to 1. */
function formatFit(counts: FormatCounts, available: readonly Format[]): number {
  const total = Object.values(counts).reduce((sum, n) => sum + (n ?? 0), 0);
  return total === 0 ? 0 : (counts[preferredFormat(counts, available)] ?? 0) / total;
}

/** How many comfortable topics this one is linked to, by prerequisite or related link. */
function closeness(topic: Topic, comfortable: ReadonlySet<string>): number {
  return [...topic.needs, ...topic.related].filter((id) => comfortable.has(id)).length;
}

/**
 * Rank the ready topics: formats the person likes, closeness to what they already
 * know, and low difficulty. Ties keep the data order. Each comes with the format to offer.
 */
export function recommend(
  topics: readonly Topic[],
  mastery: Mastery,
  counts: FormatCounts = {},
): { topic: Topic; format: Format }[] {
  const comfortable = comfortableIds(topics, mastery);
  const score = (t: Topic) =>
    FORMAT_WEIGHT * formatFit(counts, t.formats) +
    CLOSENESS_WEIGHT * closeness(t, comfortable) -
    DIFFICULTY_WEIGHT * t.difficulty;

  return readyTopics(topics, mastery)
    .map((topic) => ({ topic, score: score(topic) }))
    .sort((a, b) => b.score - a.score)
    .map(({ topic }) => ({ topic, format: preferredFormat(counts, topic.formats) }));
}

/**
 * New areas to offer on the path: start from comfortable topics and follow related
 * links (in either direction) up to two steps. `from` is the comfortable topic it
 * grew from, for lines like "Since you know habitats well, want to see seasons?".
 */
export function relatedToOffer(
  topics: readonly Topic[],
  mastery: Mastery,
): { topic: Topic; from: Topic }[] {
  const byId = new Map(topics.map((t) => [t.id, t]));
  const links = new Map(topics.map((t) => [t.id, new Set(t.related)]));
  for (const t of topics) for (const id of t.related) links.get(id)?.add(t.id);

  const seen = comfortableIds(topics, mastery);
  const queue = [...seen].map((id) => ({ id, from: id, steps: 0 }));
  const offers: { topic: Topic; from: Topic }[] = [];

  for (const { id, from, steps } of queue) {
    if (steps === RELATED_STEPS) continue;
    for (const next of links.get(id) ?? []) {
      if (seen.has(next) || !byId.has(next)) continue;
      seen.add(next);
      offers.push({ topic: byId.get(next)!, from: byId.get(from)! });
      queue.push({ id: next, from, steps: steps + 1 });
    }
  }
  return offers;
}
