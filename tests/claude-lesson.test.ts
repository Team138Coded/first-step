import type Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it, vi } from "vitest";
import { topics } from "@/data";
import { fallbackLesson } from "@/data/lessons";
import { LESSON_MODEL, lessonPrompt, requestLesson } from "@/lib/claude-lesson";

const clouds = topics.find((t) => t.id === "clouds")!;
const validLesson = fallbackLesson("clouds", 1, "story")!.lesson;

/** A stand-in client that records the request and returns a canned response. */
function fakeClient(response: { stop_reason: string; text: string }) {
  const create = vi.fn().mockResolvedValue({
    stop_reason: response.stop_reason,
    content: [{ type: "thinking", thinking: "" }, { type: "text", text: response.text }],
  });
  return { client: { beta: { messages: { create } } } as unknown as Anthropic, create };
}

describe("requestLesson", () => {
  it("returns a valid lesson from Claude", async () => {
    const { client } = fakeClient({ stop_reason: "end_turn", text: JSON.stringify(validLesson) });
    await expect(requestLesson(client, clouds, 1, "story")).resolves.toEqual(validLesson);
  });

  it("sends only the topic, subject, level, and format: nothing about the person", async () => {
    const { client, create } = fakeClient({ stop_reason: "end_turn", text: JSON.stringify(validLesson) });
    await requestLesson(client, clouds, 2, "listen");
    const request = create.mock.calls[0][0];
    expect(request.messages).toEqual([{ role: "user", content: "Topic: Clouds\nSubject: weather\nLevel: 2\nFormat: listen" }]);
    expect(request).not.toHaveProperty("metadata");
    expect(request.model).toBe(LESSON_MODEL);
  });

  it("asks for structured JSON and opts into the refusal fallback", async () => {
    const { client, create } = fakeClient({ stop_reason: "end_turn", text: JSON.stringify(validLesson) });
    await requestLesson(client, clouds, 1, "story");
    const request = create.mock.calls[0][0];
    expect(request.output_config.format.type).toBe("json_schema");
    expect(request.fallbacks).toBe("default");
    expect(request.betas).toContain("server-side-fallback-2026-07-01");
  });

  it.each([
    ["a refusal", { stop_reason: "refusal", text: "" }],
    ["a cut-off answer", { stop_reason: "max_tokens", text: '{"ideas": [' }],
    ["text that isn't JSON", { stop_reason: "end_turn", text: "Here is your lesson." }],
    ["three ideas instead of four", { stop_reason: "end_turn", text: JSON.stringify({ ideas: validLesson.ideas.slice(0, 3) }) }],
  ])("throws on %s, so the route falls back and nothing bad is cached", async (_, response) => {
    const { client } = fakeClient(response);
    await expect(requestLesson(client, clouds, 1, "story")).rejects.toThrow();
  });

  it("lets API errors through for the route to handle", async () => {
    const create = vi.fn().mockRejectedValue(new Error("network down"));
    const client = { beta: { messages: { create } } } as unknown as Anthropic;
    await expect(requestLesson(client, clouds, 1, "story")).rejects.toThrow("network down");
  });
});

describe("lessonPrompt", () => {
  it("is four plain lines", () => {
    expect(lessonPrompt(clouds, 3, "game")).toBe("Topic: Clouds\nSubject: weather\nLevel: 3\nFormat: game");
  });
});
