import type { Page } from "@playwright/test";

/*
 * Playwright can't speak into a microphone, so these tests swap in a fake recogniser
 * (it "hears" phrases the test queues) and a fake speech engine (it records what the
 * app says). Everything else is the real app: the listening loop, the command parser,
 * the reducer, and the screen.
 */
export function fakeVoice() {
  const w = window as unknown as Record<string, unknown> & { __heard: string[]; __said: string[] };
  w.__heard = [];
  w.__said = [];
  Object.defineProperty(window, "speechSynthesis", {
    configurable: true,
    value: {
      speak(u: SpeechSynthesisUtterance) {
        w.__said.push(u.text);
        setTimeout(() => u.onend?.(new Event("end") as SpeechSynthesisEvent), 20);
      },
      cancel() {},
      getVoices: () => [],
      addEventListener() {},
      removeEventListener() {},
    },
  });
  class FakeRecognition {
    active = false;
    onresult?: (e: unknown) => void;
    onerror?: (e: unknown) => void;
    onend?: () => void;
    start() {
      this.active = true;
      const tick = (left: number) => {
        if (!this.active) return;
        const phrase = w.__heard.shift();
        if (phrase !== undefined) {
          this.onresult?.({ results: [[{ transcript: phrase }]] });
          this.finish();
        } else if (left <= 0) {
          this.onerror?.({ error: "no-speech" });
          this.finish();
        } else setTimeout(() => tick(left - 1), 50);
      };
      setTimeout(() => tick(100), 50);
    }
    finish() {
      this.active = false;
      this.onend?.();
    }
    abort() {
      if (!this.active) return;
      this.onerror?.({ error: "aborted" });
      this.finish();
    }
  }
  // Chrome ships both names; replace both so the real service is never reached.
  for (const name of ["SpeechRecognition", "webkitSpeechRecognition"]) {
    Object.defineProperty(window, name, { configurable: true, value: FakeRecognition });
  }
}

export const said = (page: Page) => page.evaluate(() => (window as unknown as { __said: string[] }).__said);

/** Say a phrase, then wait past the double-tap guard, as a person would. */
export async function say(page: Page, phrase: string) {
  await page.evaluate((p) => (window as unknown as { __heard: string[] }).__heard.push(p), phrase);
  await page.waitForTimeout(600);
}
