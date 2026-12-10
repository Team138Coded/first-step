import { expect, test, type Page } from "@playwright/test";
import { fakeVoice, said, say } from "./fake-voice";

const stone = (page: Page) => page.locator("main .text-step").first();
// Story moments are checked in story.spec; here they stay out of the way.
const storyOff = () => localStorage.setItem("first-step-settings", JSON.stringify({ story: "off" }));

test.beforeEach(async ({ page }) => {
  await page.addInitScript(storyOff);
});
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
  await expect(stone(page)).toContainText("Get a bowl");
  await say(page, "why this step");
  await expect.poll(() => said(page)).toContainEqual(expect.stringMatching(/easiest thing to start right now|getting started on this one/));
  await say(page, "done");
  await expect(stone(page)).toContainText("Open the fridge");
  await expect.poll(() => said(page)).toContain("Your next step is: Open the fridge.");

  await say(page, "say it again");
  await expect(stone(page)).toContainText("Pull the fridge door open");
  await say(page, "banana");
  await expect.poll(() => said(page)).toContain("Try saying done, smaller, not now, or help.");
  await say(page, "help");
  await expect(page.getByRole("heading", { name: "What you can do" })).toBeVisible();
  await say(page, "read it");
  await expect.poll(() => said(page)).toContain("Your next step is: Pull the fridge door open.");

  for (const step of ["Take out the milk", "Pour cereal into the bowl", "Pour in the milk", "Sit down and eat", "Put the bowl in the sink"]) {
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
  await page.getByRole("button", { name: "Done" }).waitFor();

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
  for (let i = 0; i < 9; i++) await press("Done");
  await expect(page.getByText("That's breakfast done.").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Another small thing" })).toBeFocused();
});

test("without speech recognition there is no Talk button, and the buttons still work", async ({ page }) => {
  await page.addInitScript(() => {
    for (const name of ["SpeechRecognition", "webkitSpeechRecognition"]) {
      Object.defineProperty(window, name, { configurable: true, value: undefined });
    }
  });
  await page.goto("/today");
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("button", { name: "Talk" })).toHaveCount(0);
  await expect(stone(page)).toBeVisible();
});

test("the microphone stays on from screen to screen until it is turned off", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("first-step-settings", JSON.stringify({ onboarded: true, story: "off" })));
  await page.addInitScript(fakeVoice);
  await page.goto("/today");
  await page.getByRole("button", { name: "Talk" }).click();
  await expect(page.getByRole("button", { name: "Talk" })).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("link", { name: "Tasks" }).first().click(); // a screen with no voice of its own
  await expect(page.getByRole("heading", { name: "Your tasks" })).toBeVisible(); // the URL changes before the page does
  await page.getByRole("link", { name: "Learn" }).first().click();
  await expect(page).toHaveURL(/\/subjects$/);
  await expect(page.getByRole("button", { name: "Talk" })).toHaveAttribute("aria-pressed", "true");

  // Long silence no longer switches it off.
  await page.waitForTimeout(12_000);
  await expect(page.getByRole("button", { name: "Talk" })).toHaveAttribute("aria-pressed", "true");
  await say(page, "stop");
  await expect(page.getByRole("button", { name: "Talk" })).toHaveAttribute("aria-pressed", "false");
});

test("Learn reads its first question aloud on arrival", async ({ page }) => {
  await page.addInitScript(fakeVoice);
  await page.goto("/learn");
  await expect(page.getByText("Getting to know you.")).toBeVisible();
  await expect.poll(() => said(page)).toContainEqual(expect.stringMatching(/fish/i));
});

test("with a screen reader, Learn stays quiet on arrival", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("first-step-settings", JSON.stringify({ story: "off", screenReader: true })));
  await page.addInitScript(fakeVoice);
  await page.goto("/learn");
  await expect(page.getByText("Getting to know you.")).toBeVisible();
  await page.waitForTimeout(1000);
  expect(await said(page)).toEqual([]);
});

test("the help line is said once, and the app's own echo is ignored, so it never loops", async ({ page }) => {
  await page.addInitScript(fakeVoice);
  await page.goto("/");
  await page.getByRole("button", { name: "Talk" }).click();
  await expect.poll(() => said(page)).toContainEqual(expect.stringMatching(/^First step\./));
  await say(page, "come in");
  await expect(page).toHaveURL(/\/setup$/);
  await expect.poll(() => said(page)).toContain("Do you use a screen reader? Say yes or no.");

  const help = "Try saying next or back. Or say again to hear the question.";
  const helps = async () => (await said(page)).filter((line) => line === help).length;
  await say(page, "banana");
  await expect.poll(helps).toBe(1);
  await say(page, "hear the question"); // the end of its own help line, heard through the speakers
  await say(page, "banana");
  await page.waitForTimeout(1500);
  expect(await helps()).toBe(1); // shown on screen, not said again

  await say(page, "no"); // still listening, and a real answer still works
  await expect(page.getByRole("heading", { name: "How do you like to use First Step?" })).toBeVisible();
});
