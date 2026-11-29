import Anthropic from "@anthropic-ai/sdk";
import { cacheLife } from "next/cache";
import type { NextRequest } from "next/server";
import { topics } from "@/data";
import { fallbackLesson } from "@/data/lessons";
import { requestLesson } from "@/lib/claude-lesson";
import type { Format, Level } from "@/lib/engine/types";
import { isFormat, isLevel } from "@/lib/lesson";

/**
 * GET /api/lesson?topic=clouds&level=1&format=story
 *
 * With ANTHROPIC_API_KEY set, Claude writes the lesson (cached per topic, level, and
 * format). Without a key, or if anything goes wrong, the hand-written lesson is used.
 * The answer says which, and which level and format were actually used.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const topicId = params.get("topic") ?? "";
  const level = Number(params.get("level"));
  const format = params.get("format");

  if (!topics.some((t) => t.id === topicId) || !isLevel(level) || !isFormat(format)) {
    return Response.json({ error: "That topic, level, or format isn't one First Step knows." }, { status: 400 });
  }

  if (process.env.ANTHROPIC_API_KEY) {
    try {
      const lesson = await claudeLesson(topicId, level, format);
      return Response.json({ lesson, level, format, source: "claude" });
    } catch {
      // already logged inside claudeLesson; the hand-written lesson below takes over
    }
  }

  return Response.json({ ...fallbackLesson(topicId, level, format)!, source: "fallback" });
}

/** Cached per topic, level, and format. A throw is never cached, so failures retry next time. */
async function claudeLesson(topicId: string, level: Level, format: Format) {
  "use cache";
  cacheLife("weeks");
  const topic = topics.find((t) => t.id === topicId)!;
  try {
    return await requestLesson(new Anthropic({ timeout: 30_000, maxRetries: 1 }), topic, level, format);
  } catch (error) {
    // Logged here because errors leaving a cached function lose their details in production.
    const reason = error instanceof Anthropic.APIError ? `API ${error.status}` : (error as Error).message;
    console.warn(`Lesson for ${topicId} (level ${level}, ${format}) used the hand-written one: ${reason}`);
    throw error;
  }
}
