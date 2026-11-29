import type Anthropic from "@anthropic-ai/sdk";
import type { Format, Lesson, Level, Topic } from "@/lib/engine/types";
import { isLesson } from "@/lib/lesson";

/*
 * Asking Claude to write one lesson. Claude only writes the words: which topic, level,
 * and format to teach is decided by the rules in src/lib/engine. The request carries
 * the topic, its subject, the level, and the format. Nothing about the person.
 */

export const LESSON_MODEL = "claude-opus-5-5";

const SYSTEM = `You write tiny lessons for First Step, a calm learning app. The people using it are often adults with intellectual disabilities, ADHD, autism, or low vision. Many listen rather than read.

Write exactly 4 short ideas about the topic, each building gently on the one before.

Voice:
- Plain words, reading age about 8. Short sentences. Concrete, everyday examples.
- Warm and respectful, never childish. No baby talk.
- Never judge. No exclamation marks. Never use "please", "simply", "just", "correct", "wrong", or "test". No ampersands.
- Use contractions and sentence case.

Format:
- story: a tiny story about one adult in an ordinary moment of their day.
- listen: spoken style, meant to be read aloud, with a sound or two in words.
- picture: describe one picture vividly in words, so someone who can't see it can imagine it.
- game: a tiny playful thing to do in their head or the room around them.

Level 1 is a first look. Level 2 goes a little deeper. Level 3 goes deeper again, still in plain words.

For each idea give:
- text: 1 to 3 sentences, under 280 characters.
- simpler: the same idea said more simply, under 160 characters.
- check: a gentle question that feels like play, with 2 or 3 short options and the index of the option that fits. The question must make sense on its own, without the story.`;

/** The shape Claude must return. Lengths and counts are checked again by isLesson. */
const LESSON_SCHEMA = {
  type: "object",
  properties: {
    ideas: {
      type: "array",
      items: {
        type: "object",
        properties: {
          text: { type: "string" },
          simpler: { type: "string" },
          check: {
            type: "object",
            properties: {
              question: { type: "string" },
              options: { type: "array", items: { type: "string" } },
              answer: { type: "integer" },
            },
            required: ["question", "options", "answer"],
            additionalProperties: false,
          },
        },
        required: ["text", "simpler", "check"],
        additionalProperties: false,
      },
    },
  },
  required: ["ideas"],
  additionalProperties: false,
};

/** Only these four facts ever go to the API. */
export function lessonPrompt(topic: Topic, level: Level, format: Format): string {
  return `Topic: ${topic.name}\nSubject: ${topic.subject}\nLevel: ${level}\nFormat: ${format}`;
}

/**
 * One lesson from Claude. Throws on anything short of a finished, valid lesson
 * (refusal, cut off, unparseable, too long, wrong count) so the caller falls back to
 * the hand-written lesson, and so a bad answer is never cached.
 */
export async function requestLesson(client: Anthropic, topic: Topic, level: Level, format: Format): Promise<Lesson> {
  const response = await client.beta.messages.create({
    model: LESSON_MODEL,
    max_tokens: 8000,
    // If Claude declines for policy reasons, the API retries on its default fallback model.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    // Short, well-specified writing: low effort is enough and keeps it quick.
    output_config: { effort: "low", format: { type: "json_schema", schema: LESSON_SCHEMA } },
    system: SYSTEM,
    messages: [{ role: "user", content: lessonPrompt(topic, level, format) }],
  });

  if (response.stop_reason !== "end_turn") throw new Error(`Lesson not finished: ${response.stop_reason}`);
  const text = response.content.find((block) => block.type === "text")?.text ?? "";
  const lesson: unknown = JSON.parse(text);
  if (!isLesson(lesson)) throw new Error("Lesson from Claude failed validation");
  return lesson;
}
