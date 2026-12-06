import { expect, test, type Page } from "@playwright/test";
import { fakeVoice, said, say } from "./fake-voice";
import { seedFinishedBaseline } from "./seed";

/*
 * Where to start, and learning Everyday routines (SAMPLE lessons). Each path uses one
 * kind of input. Fitting answers come from src/data/curriculum/routines.json.
 */

const saved = (page: Page, key: string) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? "null"), key);
const heading = (page: Page, name: string | RegExp) => page.getByRole("heading", { level: 1, name });

/** Tab until the named control has focus, then press Enter. Fails if it never gets there. */
async function activate(page: Page, name: string) {
  for (let i = 0; i < 40; i++) {
    const focused = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      return el ? (el.getAttribute("aria-label") ?? el.textContent?.trim() ?? "") : "";
    });
    if (focused === name) {
      await page.keyboard.press("Enter");
      await page.waitForTimeout(250);
      return;
    }
    await page.keyboard.press("Tab");
  }
  throw new Error(`Never reached "${name}" with Tab`);
}

test.beforeEach(async ({ page }) => {
  await seedFinishedBaseline(page);
});

test("keyboard only: suggestions, two lessons, and a checkpoint that skips ahead", async ({ page }) => {
  await page.goto("/subjects");
  await expect(heading(page, "Where would you like to start?")).toBeVisible();
  await expect(page.getByRole("heading", { level: 2 }).first()).toHaveText("Everyday routines and planning");
  await activate(page, "Start Everyday routines and planning");

  await expect(page).toHaveURL(/\/learn\/routines$/);
  await expect(heading(page, "What comes first")).toBeVisible();
  await expect(page.getByText(/^Sample lesson\./)).toBeVisible();
  await activate(page, "Begin");
  await expect(heading(page, "What comes first")).toBeFocused();
  await activate(page, "I'm ready to try");

  await expect(heading(page, /^You want to eat toast/)).toBeFocused();
  await activate(page, "Put bread in the toaster");
  await expect(page.getByText("That fits.")).toBeVisible();
  await expect(heading(page, /^You want to wash your hands/)).toBeFocused();
  await activate(page, "Turn on the tap");
  await activate(page, "Write the message");

  await expect(heading(page, "Where could you use this?")).toBeFocused();
  await activate(page, "At home");
  await expect(heading(page, "That's a good place to stop")).toBeFocused();
  await expect(page.getByText("Next time: Three steps in order.")).toBeVisible();

  await activate(page, "Start: Three steps in order");
  await activate(page, "I'm ready to try");
  for (const answer of ["Put the top slice on", "Open the door and go", "Dry the plate"]) await activate(page, answer);
  await activate(page, "Meals");

  // Two lessons with every answer fitting: a quick check is offered.
  await activate(page, "Skip ahead with a quick check");
  await expect(page.getByText("Quick check")).toBeVisible();
  await activate(page, "Put one pen away");
  await activate(page, "Open a new email");
  await expect(heading(page, "You can skip ahead")).toBeFocused();
  await expect(page.getByText("Next time: Parts of a job.")).toBeVisible();

  // The place is saved, and nothing on screen scores anything.
  await page.reload();
  await expect(heading(page, "You can skip ahead")).toBeVisible();
  await expect(page.locator("main")).not.toContainText(/correct|wrong|score|%|Starting out|Ready to move on/i);
  const courses = await saved(page, "first-step-courses");
  expect(courses.chosen).toEqual(["routines"]);
  expect(courses.courses.routines.done.map((d: { how: string }) => d.how)).toEqual(["learned", "learned", "skipped"]);

  // Home now leads straight back into the subject.
  await page.goto("/");
  await expect(page).toHaveURL(/\/learn\/routines$/);
});

test("struggling switches the way of asking, then stops kindly", async ({ page }) => {
  await page.goto("/learn/routines");
  await page.getByRole("button", { name: "Begin" }).click();
  await page.getByRole("button", { name: "I'm ready to try" }).click();
  const notSure = page.getByRole("button", { name: "I'm not sure" });

  await notSure.click();
  await expect(page.getByText("Let's try another one.")).toBeVisible();
  await notSure.click();
  await expect(page.getByText("Here's a smaller step to help.")).toBeVisible();
  await expect(page.getByText("You can only send something once it is written.")).toBeVisible();
  await notSure.click();
  await notSure.click();
  await expect(page.getByText("Here's an example to help.")).toBeVisible();
  await expect(page.getByText(/^For example: to wash your hands|^For example: to post a letter/)).toBeVisible();
  await notSure.click();
  await notSure.click();

  // Every way tried, and no easier lesson before the first: a gentle stop, same lesson next time.
  await expect(heading(page, "Let's stop here for today")).toBeFocused();
  await expect(page.getByText("Next time: What comes first.")).toBeVisible();
  await expect(page.locator("main")).not.toContainText(/wrong|failed|try harder/i);
});

test("voice only: choose a subject and learn a lesson", async ({ page }) => {
  await page.addInitScript(fakeVoice);
  await page.goto("/subjects");
  await page.getByRole("button", { name: "Talk" }).click();
  await expect.poll(() => said(page)).toContainEqual(expect.stringMatching(/^Suggested: Everyday routines and planning\./));
  await say(page, "everyday routines and planning");
  await expect(page).toHaveURL(/\/learn\/routines$/);

  await say(page, "begin");
  await expect.poll(() => said(page)).toContainEqual(expect.stringMatching(/^Most jobs have steps/));
  await say(page, "ready");
  for (const answer of ["put bread in the toaster", "turn on the tap", "write the message"]) await say(page, answer);
  await say(page, "at home");
  await expect.poll(() => said(page)).toContainEqual(expect.stringContaining("Next time: Three steps in order."));
  await say(page, "start");
  await expect(heading(page, "Three steps in order")).toBeVisible();
});

test.describe("before the baseline is done", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.removeItem("first-step-baseline"));
  });
  for (const route of ["/subjects", "/learn/routines"]) {
    test(`${route} leads to the baseline first`, async ({ page }) => {
      await page.goto(route);
      await expect(page).toHaveURL(/\/baseline$/);
    });
  }
});
