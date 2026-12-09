import { expect, test, type Page } from "@playwright/test";
import { fakeVoice, said, say } from "./fake-voice";
import { seedChapter3Seen } from "./seed";

/*
 * The new front of the app: the door, setup, and the baseline shell. Each path is
 * walked with one kind of input only. The questions are samples.
 */

const html = (page: Page) => page.locator("html");
const saved = (page: Page, key: string) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? "null"), key);

/** Tab until the named control has focus, then press a key. Fails if it never gets there. */
async function activate(page: Page, name: string, key = "Enter") {
  for (let i = 0; i < 40; i++) {
    const focused = await page.evaluate(() => {
      const el = document.activeElement as HTMLInputElement | null;
      return el ? (el.getAttribute("aria-label") ?? el.labels?.[0]?.textContent?.trim() ?? el.textContent?.trim() ?? "") : "";
    });
    if (focused === name) {
      await page.keyboard.press(key);
      await page.waitForTimeout(250);
      return;
    }
    await page.keyboard.press("Tab");
  }
  throw new Error(`Never reached "${name}" with Tab`);
}

/** Settings and a finished setup, as the app saves them. */
async function setUp(page: Page, settings: Record<string, unknown> = {}) {
  await page.addInitScript((s) => {
    localStorage.setItem("first-step-settings", JSON.stringify({ onboarded: true, ...s }));
  }, settings);
}

test("keyboard only: the door, setup, and the whole baseline shell", async ({ page }) => {
  test.slow(); // the whole baseline, one key at a time, at a person's pace
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "First step." })).toBeVisible();
  await activate(page, "Come in");

  await expect(page).toHaveURL(/\/setup$/);
  await expect(page.getByRole("heading", { name: "Do you use a screen reader?" })).toBeVisible();
  await activate(page, "No");

  await expect(page.getByRole("heading", { name: "How do you like to use First Step?" })).toBeFocused();
  await activate(page, "Keyboard", "Space");
  await activate(page, "Next");

  await expect(page.getByRole("heading", { name: "How should First Step sound?" })).toBeFocused();
  await activate(page, "Next");

  await expect(page.getByRole("heading", { name: "Moving scenes or still ones?" })).toBeFocused();
  await activate(page, "Next");
  await expect(page.getByRole("heading", { name: "Soft sounds" })).toBeFocused();
  await activate(page, "Next");

  await expect(page.getByRole("heading", { name: "Make reading easy" })).toBeFocused();
  // A radio group is one tab stop; arrows move inside it, as in any radio group.
  for (let i = 0; i < 40 && !(await page.evaluate(() => !!document.activeElement?.closest('[aria-label="Text size"]'))); i++) {
    await page.keyboard.press("Tab");
  }
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(100); // a person's pace: the group moves its tab stop between presses
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Larger", exact: true })).toBeFocused();
  await page.keyboard.press("Space");
  await expect(html(page)).toHaveAttribute("data-text-size", "larger");
  await activate(page, "Next");

  await expect(page.getByRole("heading", { name: "How should Wren talk?" })).toBeFocused();
  await activate(page, "Next");

  await expect(page.getByRole("heading", { name: "Hide everything but the task?" })).toBeFocused();
  await activate(page, "No, show everything");
  await expect(page.getByRole("heading", { name: "You're all set" })).toBeFocused();
  await activate(page, "Carry on");

  // Chapter 1: one tiny real job first. It can be skipped; then the baseline, as before.
  await expect(page).toHaveURL(/\/first-hop$/);
  await activate(page, "Skip this for now");

  // Saved as chosen; sound stays off until turned on.
  await expect(page).toHaveURL(/\/baseline$/);
  // Chapter 3 opens the first walk; Skip has focus, and Enter carries on.
  await expect(page.getByRole("dialog", { name: "Chapter 3: The Library Branch" })).toBeVisible();
  await activate(page, "Skip");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const settings = await saved(page, "first-step-settings");
  expect(settings).toMatchObject({ onboarded: true, inputs: ["keyboard"], textSize: "larger", chime: false, focusMode: false });

  // The hallway intro says plainly why, then starts.
  await expect(page.getByText("Nothing here is a test you can fail.")).toBeVisible();
  await activate(page, "Start");

  // Each domain starts in the middle. Every question says it is a sample.
  const question = (name: RegExp) => expect(page.getByRole("heading", { level: 1, name })).toBeFocused();
  await question(/^A bus leaves at 10 o'clock/);
  await expect(page.getByText("Sample question")).toBeVisible();
  await expect(page.getByRole("button", { name: "I need a break" })).toBeVisible();
  await activate(page, "Quarter to 10");
  // That fitted, so the next question is a step harder.
  await question(/^You need to tidy your room/);
  await activate(page, "I'm not sure");
  // "Not sure" steps back down, to the gentler unseen question.
  await question(/^It is morning/);
  await activate(page, "Getting dressed");

  // Two changes of direction end the domain. A rest after three answers.
  await expect(page.getByRole("heading", { name: "Time for a rest" })).toBeFocused();
  await activate(page, "Carry on");
  await question(/^You keep losing your keys/);

  // A break keeps the place, and so does leaving and coming back.
  await activate(page, "I need a break");
  await expect(page.getByRole("heading", { name: "Take your time" })).toBeFocused();
  await activate(page, "Carry on");
  await page.reload();
  await expect(page.getByRole("heading", { name: "Take your time" })).toBeVisible();
  await activate(page, "Carry on");
  await question(/^You keep losing your keys/);

  // "Not sure" all the way down ends each domain at its easiest question.
  const done = page.getByRole("heading", { name: "That's all the questions for now" });
  for (let i = 0; i < 40 && !(await done.isVisible()); i++) {
    await activate(page, (await page.getByRole("heading", { name: "Time for a rest" }).isVisible()) ? "Carry on" : "I'm not sure");
  }
  await expect(done).toBeFocused();

  const baseline = await saved(page, "first-step-baseline");
  expect(baseline.answers).toHaveLength(3 + 3 * 6);
  expect(baseline.answers.slice(0, 3)).toEqual([
    { itemId: "sample-routines-3", choice: 1, by: "hand", heardAgain: false },
    { itemId: "sample-routines-4", choice: "notSure", by: "hand", heardAgain: false },
    { itemId: "sample-routines-2", choice: 1, by: "hand", heardAgain: false },
  ]);

  // Nothing on screen marks an answer right or wrong, and the profile stays out of sight.
  await expect(page.locator("main")).not.toContainText(/correct|wrong|score|%|Starting out|Building|Confident|Ready to move on/i);
  await activate(page, "See where to start");
  await expect(page).toHaveURL(/\/subjects$/);

  // Home now goes on to where to start.
  await page.goto("/");
  await expect(page).toHaveURL(/\/subjects$/);
});

test("voice only: the door, setup, and the baseline shell", async ({ page }) => {
  await page.addInitScript(fakeVoice);
  await page.goto("/");

  // The one tap a browser requires before it will open the microphone.
  await page.getByRole("button", { name: "Talk" }).click();
  await expect.poll(() => said(page)).toContainEqual(expect.stringMatching(/^First step\./));
  await say(page, "come in");
  await expect(page).toHaveURL(/\/setup$/);

  // Listening carries on to the next screen with no new tap.
  await expect(page.getByRole("button", { name: "Talk" })).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => said(page)).toContain("Do you use a screen reader? Say yes or no.");
  await say(page, "no");
  await expect(page.getByRole("heading", { name: "How do you like to use First Step?" })).toBeVisible();
  await say(page, "voice");
  await expect.poll(() => said(page)).toContain("Voice, chosen.");
  await say(page, "next");
  await say(page, "slower");
  await expect(page.getByText("Speed: Gentle", { exact: true })).toBeVisible();
  await say(page, "next");
  await say(page, "step by step");
  await say(page, "next");
  await say(page, "next");
  await say(page, "larger text");
  await expect(html(page)).toHaveAttribute("data-text-size", "large");
  await say(page, "banana");
  await expect.poll(() => said(page)).toContain("Try saying next or back. Or say again to hear the question.");
  await say(page, "next");
  await expect(page.getByRole("heading", { name: "How should Wren talk?" })).toBeVisible();
  await say(page, "easy read");
  await expect.poll(() => said(page)).toContain("Reading: Easy Read.");
  await say(page, "next");
  await say(page, "no");
  await say(page, "carry on");

  // The first little job, by voice, then its chapter moment, then the baseline.
  await expect(page).toHaveURL(/\/first-hop$/);
  await say(page, "done");
  await say(page, "done");
  await expect(page.getByRole("dialog", { name: "Chapter 1: The First Hop" })).toBeVisible();
  await say(page, "skip");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await say(page, "carry on");
  await expect(page).toHaveURL(/\/baseline$/);
  // Chapter 3 opens the first walk, and voice skips it too.
  await expect(page.getByRole("dialog", { name: "Chapter 3: The Library Branch" })).toBeVisible();
  await say(page, "skip");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // Step by step was chosen: the intro is one beat at a time, moved by voice.
  await expect(page.getByRole("heading", { name: "Getting to know you" })).toBeVisible();
  await say(page, "next");
  await expect(page.getByRole("heading", { name: "How it works" })).toBeFocused();
  await say(page, "start");

  await expect.poll(() => said(page)).toContainEqual(expect.stringMatching(/^A bus leaves at 10 o'clock\./));
  await say(page, "quarter to ten");
  await expect(page.getByRole("heading", { name: /^You need to tidy your room/ })).toBeVisible();
  await say(page, "again");
  await say(page, "pick up one thing from the floor");
  await say(page, "post the letter");
  // The hardest question fitted, so the domain ends there.
  await expect(page.getByRole("heading", { name: "Time for a rest" })).toBeVisible();
  await say(page, "carry on");
  await say(page, "I need a break");
  await expect(page.getByRole("heading", { name: "Take your time" })).toBeVisible();
  await say(page, "carry on");
  await expect(page.getByRole("heading", { name: /^You keep losing your keys/ })).toBeVisible();

  const baseline = await saved(page, "first-step-baseline");
  expect(baseline.answers).toEqual([
    { itemId: "sample-routines-3", choice: 1, by: "voice", heardAgain: false },
    { itemId: "sample-routines-4", choice: 2, by: "voice", heardAgain: true },
    { itemId: "sample-routines-5", choice: 0, by: "voice", heardAgain: false },
  ]);
});

test.describe("scene modes", () => {
  test("Calm stacks the beats; Step shows one at a time with Next and Back", async ({ page }) => {
    await setUp(page, { experience: "calm" });
    await seedChapter3Seen(page);
    await page.goto("/baseline");
    await expect(page.getByRole("heading", { name: "Getting to know you", level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "How it works", level: 2 })).toBeVisible();
    await expect(page.locator(".scene-drift, video")).toHaveCount(0);

    await page.getByRole("radio", { name: "Step by step" }).click();
    await expect(page.getByRole("heading", { name: "How it works" })).toHaveCount(0);
    await page.getByRole("button", { name: "Next" }).click();
    await expect(page.getByRole("heading", { name: "How it works", level: 1 })).toBeFocused();
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page.getByRole("heading", { name: "Getting to know you", level: 1 })).toBeFocused();
  });

  test("Cinematic plays the scene's muted loop; less motion keeps it still and says so", async ({ page }) => {
    await setUp(page, { experience: "cinematic" });
    await page.goto("/baseline");
    const clip = page.locator("[aria-hidden] video");
    await expect(clip).toHaveCount(1);
    expect(await clip.evaluate((v: HTMLVideoElement) => v.muted && v.loop)).toBe(true);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(page.locator(".scene-drift, video")).toHaveCount(0);
    await expect(page.getByText("Less motion is on, so scenes stay still.")).toBeVisible();
  });

  test("a clip that fails to load leaves the still in place", async ({ page }) => {
    await page.route("**/clips/**", (route) => route.abort());
    await setUp(page, { experience: "cinematic" });
    await page.goto("/baseline");
    await expect(page.locator("video")).toHaveCount(0);
    await expect(page.locator("[aria-hidden] img")).toHaveCount(1);
  });

  test("the scene layer is hidden from screen readers, and a failed picture leaves a finished page", async ({ page }) => {
    await page.route("**/scenes/**", (route) => route.abort());
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "First step." })).toBeVisible();
    const layer = page.locator("main [aria-hidden].fixed");
    await expect(layer).toHaveCount(1);
    await expect(layer.locator("img")).toHaveCount(0);
    expect(await layer.locator("div").first().evaluate((el) => getComputedStyle(el).backgroundImage)).toContain("gradient");
    // The scene is described in words, in the content layer.
    await page.getByText("Describe this scene").click();
    await expect(page.getByText(/^A quiet street at dawn./)).toBeVisible();
  });
});

test("focus mode hides the menu but keeps More, where Settings is", async ({ page }) => {
  await setUp(page, { focusMode: true });
  await page.goto("/baseline");
  await expect(html(page)).toHaveAttribute("data-focus-mode", "true");
  // Settings lives under More, which stays.
  await expect(page.getByRole("link", { name: "More" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Today" })).toBeHidden();
  await expect(page.getByRole("radio", { name: "Still" })).toBeHidden();
});
