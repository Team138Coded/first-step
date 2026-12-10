import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type FakeUtterance = { text: string; rate: number; onend?: () => void; onerror?: () => void };

// A stand-in speech engine: records what is said; tests decide when each line ends.
let said: FakeUtterance[];

beforeEach(() => {
  vi.useFakeTimers();
  vi.resetModules();
  said = [];
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal(
    "SpeechSynthesisUtterance",
    class {
      rate = 1;
      constructor(public text: string) {}
    },
  );
  vi.stubGlobal("speechSynthesis", { speak: (u: FakeUtterance) => said.push(u), cancel: vi.fn() });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const load = () => import("@/lib/voice/speak");

describe("speak", () => {
  it("says queued lines one after another", async () => {
    const { speak } = await load();
    const first = speak("Open the fridge", { interrupt: false });
    const second = speak("Take out the milk", { interrupt: false });
    expect(said.map((u) => u.text)).toEqual(["Open the fridge"]);
    said[0].onend!();
    await first;
    expect(said.map((u) => u.text)).toEqual(["Open the fridge", "Take out the milk"]);
    said[1].onend!();
    await second;
  });

  it("cancels cleanly: a new line replaces the old, and every pending line resolves", async () => {
    const { speak, speechIdle } = await load();
    const old = speak("Open the fridge", { interrupt: false });
    const pending = speak("Take out the milk", { interrupt: false });
    const fresh = speak("Stand up");
    await old;
    await pending;
    vi.advanceTimersByTime(60);
    expect(said.map((u) => u.text)).toEqual(["Open the fridge", "Stand up"]);
    said[0].onend?.(); // a late event from the cancelled line changes nothing
    expect(said).toHaveLength(2);
    said[1].onend!();
    await fresh;
    await speechIdle();
  });

  it("after a screen cuts its own line, the next screen's first line still gets a beat before it starts", async () => {
    const { speak, cancelSpeech } = await load();
    void speak("Reading: Easy Read.");
    cancelSpeech(); // the old screen leaves mid-line
    void speak("There's one small thing to do. Go to a window.");
    expect(said.map((u) => u.text)).toEqual(["Reading: Easy Read."]); // not queued in the same tick as cancel
    vi.advanceTimersByTime(60);
    expect(said.map((u) => u.text)).toEqual(["Reading: Easy Read.", "There's one small thing to do. Go to a window."]);
  });

  it("starts at once when nothing was cut", async () => {
    const { speak } = await load();
    void speak("Go to a window.");
    expect(said.map((u) => u.text)).toEqual(["Go to a window."]);
  });

  it("keeps the rate between 0.6 and 1.4", async () => {
    const { speak } = await load();
    void speak("Slow", { rate: 0.1 });
    expect(said[0].rate).toBe(0.6);
  });

  it("never waits forever if the engine goes quiet", async () => {
    const { speak } = await load();
    const line = speak("Open the fridge");
    vi.advanceTimersByTime(10_000);
    await expect(line).resolves.toBeUndefined();
  });

  it("tells listeners when it starts, so the microphone can stop", async () => {
    const { speak, onSpeechStart } = await load();
    const started = vi.fn();
    onSpeechStart(started);
    void speak("Open the fridge");
    expect(started).toHaveBeenCalledOnce();
  });

  it("does nothing for an empty line", async () => {
    const { speak } = await load();
    await speak("   ");
    expect(said).toHaveLength(0);
  });
});
