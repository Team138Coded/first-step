import type { Check, Format, Lesson, Level } from "@/lib/engine/types";
import adding from "./adding-small-numbers.json";
import animalNames from "./animal-names.json";
import clouds from "./clouds.json";
import counting10 from "./counting-to-10.json";
import counting100 from "./counting-to-100.json";
import foodChains from "./food-chains.json";
import habitats from "./habitats.json";
import money from "./money-basics.json";
import seasons from "./seasons.json";
import sunAndRain from "./sun-and-rain.json";
import time from "./telling-time.json";
import waterCycle from "./water-cycle.json";
import weatherClothes from "./weather-and-clothes.json";
import whatTheyEat from "./what-animals-eat.json";
import whereTheyLive from "./where-animals-live.json";

/** One idea, told three ways, with one simpler wording and one light check shared by all three. */
type Telling = { story: string; listen: string; picture: string; simpler: string; check: Check };
type TopicLessons = { "1": Telling[]; "2": Telling[] };

const LESSONS: Record<string, TopicLessons> = {
  "animal-names": animalNames,
  "where-animals-live": whereTheyLive,
  "what-animals-eat": whatTheyEat,
  habitats,
  "food-chains": foodChains,
  "counting-to-10": counting10,
  "counting-to-100": counting100,
  "adding-small-numbers": adding,
  "telling-time": time,
  "money-basics": money,
  "sun-and-rain": sunAndRain,
  clouds,
  seasons,
  "weather-and-clothes": weatherClothes,
  "water-cycle": waterCycle,
};

/** The formats with hand-written lessons. "game" is written by Claude only. */
export const FALLBACK_FORMATS = ["story", "listen", "picture"] as const;
type FallbackFormat = (typeof FALLBACK_FORMATS)[number];

/**
 * A hand-written lesson, for when there's no API key or the request fails. Level 3 is
 * written by Claude only, so it falls back to level 2; "game" falls back to a story.
 * Returns what was actually used, so the screen labels it truthfully.
 */
export function fallbackLesson(
  topicId: string,
  level: Level,
  format: Format,
): { lesson: Lesson; level: Level; format: Format } | undefined {
  const topic = LESSONS[topicId];
  if (!topic) return undefined;
  const usedLevel = level === 3 ? 2 : level;
  const usedFormat: FallbackFormat = format === "game" ? "story" : format;
  const ideas = topic[usedLevel === 1 ? "1" : "2"].map((t) => ({ text: t[usedFormat], simpler: t.simpler, check: t.check }));
  return { lesson: { ideas }, level: usedLevel, format: usedFormat };
}
