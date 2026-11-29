import { expect, test, type Page } from "@playwright/test";

/*
 * Playwright can't speak into a microphone, so these tests swap in a fake recogniser
 * (it "hears" phrases the test queues) and a fake speech engine (it records what the
 * app says). Everything else is the real app: the listening loop, the command parser,
 * the reducer, and the screen.
 */
function fakeVoice() {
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

const stone = (page: Page) => page.locator("main .text-step").first();
const said = (page: Page) => page.evaluate(() => (window as unknown as { __said: string[] }).__said);

/** Say a phrase, then wait past the double-tap guard, as a person would. */
async function say(page: Page, phrase: string) {
  await page.evaluate((p) => (window as unknown as { __heard: string[] }).__heard.push(p), phrase);
  await page.waitForTimeout(600);
}

test("voice only: Make breakfast from start to finish", async ({ page }) => {
  await page.addInitScript(fakeVoice);
  await page.goto("/today");

  // The one tap a browser requires before it will open the microphone.
  const talk = page.getByRole("button", { name: "Talk" });
  await talk.click();
  await expect(talk).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Listening", { exact: true })).toBeVisible();
  await expect.poll(() => said(page)).toContainEqual(expect.stringMatching(/^Your first step is: /));

  for (let i = 0; i < 4 && !(await stone(page).textContent())?.includes("Walk to the kitchen"); i++) {
    await say(page, "not now");
  }
  await expect(stone(page)).toContainText("Walk to the kitchen");

  await say(page, "That's too hard");
  await expect(stone(page)).toContainText("Stand up");
  await expect.poll(() => said(page)).toContain("Let's make that smaller. Stand up.");
  await say(page, "I did it");
  await expect(stone(page)).toContainText("Take one step toward the door");
  await say(page, "done");
  await expect(stone(page)).toContainText("Open the fridge");
  await expect.poll(() => said(page)).toContain("Your next step is: Open the fridge.");

  await say(page, "say it again");
  await expect(stone(page)).toContainText("Pull the fridge door open");
  await say(page, "banana");
  await expect.poll(() => said(page)).toContain("Try saying done, smaller, again, or not now.");
  await say(page, "read it");
  await expect.poll(() => said(page)).toContain("Your next step is: Pull the fridge door open.");

  for (const step of ["Get a bowl", "Take out the milk", "Pour cereal into the bowl", "Pour in the milk", "Sit down and eat", "Put the bowl in the sink"]) {
    await say(page, "next");
    await expect(stone(page)).toContainText(step);
  }
  await say(page, "I'm done");
  await expect(page.getByText("That's breakfast done.").first()).toBeVisible();
  await expect.poll(() => said(page)).toContain("That's breakfast done.");

  await say(page, "stop");
  await expect(talk).toHaveAttribute("aria-pressed", "false");
});

test("keyboard only: Make breakfast with Tab and Enter", async ({ page }) => {
  await page.goto("/today");
  await page.getByRole("button", { name: "I did it" }).waitFor();

  async function press(name: string) {
    for (let i = 0; i < 30; i++) {
      const focused = await page.evaluate(() => document.activeElement?.textContent?.trim());
      if (focused === name) break;
      await page.keyboard.press("Tab");
    }
    await expect(page.getByRole("button", { name, exact: true })).toBeFocused();
    await page.keyboard.press("Enter");
    await page.waitForTimeout(450);
  }

  for (let i = 0; i < 4 && !(await stone(page).textContent())?.includes("Walk to the kitchen"); i++) {
    await press("Not now");
  }
  await press("Make it smaller");
  await expect(stone(page)).toContainText("Stand up");
  // Two finer sub-steps, then the seven remaining steps.
  for (let i = 0; i < 9; i++) await press("I did it");
  await expect(page.getByText("That's breakfast done.").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Find a next step" })).toBeFocused();
});

test("without speech recognition there is no Talk button, and the buttons still work", async ({ page }) => {
  await page.addInitScript(() => {
    for (const name of ["SpeechRecognition", "webkitSpeechRecognition"]) {
      Object.defineProperty(window, name, { configurable: true, value: undefined });
    }
  });
  await page.goto("/today");
  await page.getByRole("button", { name: "I did it" }).click();
  await expect(page.getByRole("button", { name: "Talk" })).toHaveCount(0);
  await expect(stone(page)).toBeVisible();
});
