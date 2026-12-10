import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listenOnce, STEADY_MS } from "@/lib/voice/listen";
import { parseCommand } from "@/lib/voice/commands";

/** A recogniser the test drives: `say(text, final)` delivers a guess; abort ends the turn. */
class FakeRecognition {
  static last: FakeRecognition;
  interimResults = false;
  aborted = false;
  onresult: ((e: unknown) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  constructor() {
    FakeRecognition.last = this;
  }
  start() {}
  abort() {
    this.aborted = true;
    this.onerror?.({ error: "aborted" });
    this.onend?.();
  }
  say(text: string, isFinal = false) {
    this.onresult?.({ results: [Object.assign([{ transcript: text }], { isFinal })] });
  }
}

const accept = (alts: string[]) => parseCommand(alts) !== undefined;

describe("listenOnce: acting on a steady early guess", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("window", { SpeechRecognition: FakeRecognition });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("hands over a known command once it has stayed the same briefly, without waiting for the pause", async () => {
    const turn = listenOnce("en-US", accept);
    expect(FakeRecognition.last.interimResults).toBe(true);
    FakeRecognition.last.say("next");
    vi.advanceTimersByTime(STEADY_MS - 1);
    expect(FakeRecognition.last.aborted).toBe(false);
    vi.advanceTimersByTime(1);
    await expect(turn.result).resolves.toEqual({ kind: "heard", alternatives: ["next"] });
  });

  it("waits while the guess is still growing ('not' then 'not now')", async () => {
    listenOnce("en-US", (alts) => alts[0] === "not now" || alts[0] === "not");
    FakeRecognition.last.say("not");
    vi.advanceTimersByTime(STEADY_MS - 50);
    FakeRecognition.last.say("not now");
    vi.advanceTimersByTime(STEADY_MS - 50);
    expect(FakeRecognition.last.aborted).toBe(false); // the timer restarted with the longer guess
    vi.advanceTimersByTime(50);
    expect(FakeRecognition.last.aborted).toBe(true);
  });

  it("does not cut off a guess the screen doesn't know; the browser's own pause ends it", () => {
    listenOnce("en-US", accept);
    FakeRecognition.last.say("hello there");
    vi.advanceTimersByTime(STEADY_MS * 5);
    expect(FakeRecognition.last.aborted).toBe(false);
  });

  it("without accept, waits for the final result as before", () => {
    listenOnce("en-US");
    expect(FakeRecognition.last.interimResults).toBe(false);
  });
});

describe("isEcho: the app's own words coming back", () => {
  it("is an echo when every word heard was in the line just said", async () => {
    const { isEcho } = await import("@/lib/voice/use-voice");
    const help = "Try saying next or back. Or say again to hear the question.";
    expect(isEcho("the question", help)).toBe(true);
    expect(isEcho("Hear the question.", help)).toBe(true);
    expect(isEcho("banana", help)).toBe(false);
    expect(isEcho("the question please", help)).toBe(false);
    expect(isEcho("", help)).toBe(false);
    expect(isEcho("the question", "")).toBe(false);
  });
});
