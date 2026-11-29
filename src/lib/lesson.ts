import type { Format, Lesson, Level } from "@/lib/engine/types";

export const FORMATS: readonly Format[] = ["story", "listen", "picture", "game"];
export const LEVELS: readonly Level[] = [1, 2, 3];
export const IDEAS_PER_LESSON = 4;

// Limits keep every idea short enough to read in one breath and fit on one stone.
export const LIMITS = { text: 300, simpler: 200, question: 160, option: 60 } as const;

const isText = (v: unknown, max: number): v is string => typeof v === "string" && v.trim().length > 0 && v.length <= max;

/**
 * Trust boundary for lessons from Claude, the cache, or local storage: exactly four
 * ideas, each with short text, a simpler wording, and a check with 2 or 3 options.
 */
export function isLesson(v: unknown): v is Lesson {
  if (typeof v !== "object" || v === null) return false;
  const ideas = (v as { ideas?: unknown }).ideas;
  return (
    Array.isArray(ideas) &&
    ideas.length === IDEAS_PER_LESSON &&
    ideas.every((idea) => {
      if (typeof idea !== "object" || idea === null) return false;
      const { text, simpler, check } = idea as Record<string, unknown>;
      if (!isText(text, LIMITS.text) || !isText(simpler, LIMITS.simpler)) return false;
      if (typeof check !== "object" || check === null) return false;
      const { question, options, answer } = check as Record<string, unknown>;
      return (
        isText(question, LIMITS.question) &&
        Array.isArray(options) &&
        options.length >= 2 &&
        options.length <= 3 &&
        options.every((o) => isText(o, LIMITS.option)) &&
        Number.isInteger(answer) &&
        (answer as number) >= 0 &&
        (answer as number) < options.length
      );
    })
  );
}

export const isFormat = (v: unknown): v is Format => FORMATS.includes(v as Format);
export const isLevel = (v: unknown): v is Level => LEVELS.includes(v as Level);

/** Plain words for each format, for the lesson intro. */
export const FORMAT_LABEL: Record<Format, string> = {
  story: "A short story",
  listen: "Listen along",
  picture: "A picture in words",
  game: "A little game",
};
