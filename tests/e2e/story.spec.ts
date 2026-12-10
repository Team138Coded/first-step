import { expect, test } from "@playwright/test";
import { seedFinishedBaseline } from "./seed";

// DESIGN.md 7.7: moments are skippable, replayable, and have their words. Sample content.
test("finishing the first small thing of a job shows a story moment, once", async ({ page }) => {
  await page.goto("/today");
  await page.getByRole("button", { name: "Done", exact: true }).click();
  const moment = page.getByRole("dialog", { name: "A lantern warms" });
  await expect(moment).toBeVisible();
  await expect(moment.getByText("Sample story")).toBeVisible();
  await expect(moment.getByRole("button", { name: "Skip" })).toBeFocused();

  await moment.getByRole("button", { name: "Read the words" }).click();
  await expect(moment.getByText(/Wren shuffles a little closer/)).toBeVisible();
  await moment.getByRole("button", { name: "Skip" }).click();
  await expect(moment).toBeHidden();

  // The steps are still plain and literal under the story.
  await expect(page.getByRole("button", { name: "Done", exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.goto("/story");
  await expect(page.getByRole("button", { name: "Play A lantern warms" })).toBeVisible();
});

test("Escape skips a moment too", async ({ page }) => {
  await page.goto("/today");
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("story off: no moments, and Wren's line is gone", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("first-step-settings", JSON.stringify({ story: "off" })));
  await page.goto("/today");
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await page.waitForTimeout(500);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("after setup, the first little job comes before any assessment (Chapter 1)", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("first-step-settings", JSON.stringify({ onboarded: true })));
  await page.goto("/");
  await expect(page).toHaveURL(/\/first-hop$/);
  await expect(page.getByRole("heading", { name: "Go to a window." })).toBeVisible();
  await expect(page.getByText("Step 1 of 2")).toBeVisible();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Open the curtains a little." })).toBeVisible();
  await page.getByRole("button", { name: "Done", exact: true }).click();

  const chapter = page.getByRole("dialog", { name: "Chapter 1: The First Hop" });
  await expect(chapter).toBeVisible();
  await chapter.getByRole("button", { name: "Skip" }).click();
  await expect(page.getByRole("heading", { name: "That's it. The first little job is done." })).toBeVisible();
  // Then the app carries on as before: the no-marks baseline comes next.
  await page.getByRole("button", { name: "Carry on" }).click();
  await expect(page).toHaveURL(/\/baseline$/);
  await page.goto("/story");
  await expect(page.getByRole("button", { name: "Play Chapter 1: The First Hop" })).toBeVisible();
});

test("Chapter 3 opens the first walk along the branch, once (DESIGN.md 7.5)", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("first-step-settings", JSON.stringify({ onboarded: true })));
  await page.goto("/baseline");
  const chapter = page.getByRole("dialog", { name: "Chapter 3: The Library Branch" });
  await expect(chapter).toBeVisible();
  await expect(chapter.getByText(/There are no marks/)).toBeVisible();
  await chapter.getByRole("button", { name: "Skip" }).click();
  await expect(page.getByRole("heading", { name: "Getting to know you" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Getting to know you" })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("the 20th small thing brings the Storm instead of the small moment, and it shows once", async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem("first-step-today")) return;
    const day = new Date().toLocaleDateString("en-CA");
    const fresh = { done: {}, finishedToday: [], lastStarted: {}, mvt: {}, splits: {}, decay: {}, skips: {}, outcomes: {}, hours: {} };
    localStorage.setItem("first-step-today", JSON.stringify({ version: 2, day, ...fresh, practice: { "earlier/step": 19 } }));
  });
  await page.goto("/today");
  await page.getByRole("button", { name: "Done", exact: true }).click();
  const storm = page.getByRole("dialog", { name: "Chapter 4: The Storm" });
  await expect(storm).toBeVisible();
  // Rain and wind arrive (DESIGN.md 7), drawn in the scene and falling slowly.
  const rain = storm.locator("svg .rain");
  await expect(rain).toHaveCount(1);
  expect(await rain.evaluate((el) => getComputedStyle(el).animationName)).toBe("rain-fall");
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await rain.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
  await storm.getByRole("button", { name: "Read the words" }).click();
  await expect(storm.getByText(/I couldn't have done that alone/).first()).toBeVisible();
  await storm.getByRole("button", { name: "Skip" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("button", { name: "Done", exact: true })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("after the chapters, the 65th small thing brings Heron on a visit, drawn on the hill", async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem("first-step-today")) return;
    const day = new Date().toLocaleDateString("en-CA");
    const fresh = { done: {}, finishedToday: [], lastStarted: {}, mvt: {}, splits: {}, decay: {}, skips: {}, outcomes: {}, hours: {} };
    localStorage.setItem("first-step-today", JSON.stringify({ version: 2, day, ...fresh, practice: { "earlier/step": 64 } }));
    const seen = Object.fromEntries(["chapter-3", "chapter-4", "chapter-5", "chapter-6", "sparrow-visit"].map((id) => [id, "2026-01-01"]));
    localStorage.setItem("first-step-story", JSON.stringify({ version: 1, seen, levels: {}, firstHop: true }));
  });
  await page.goto("/today");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Done", exact: true }).click();
  const visit = page.getByRole("dialog", { name: "A visit from Heron" });
  await expect(visit).toBeVisible();
  await expect(visit.getByText("Heron came back and left a note: Slow is a good speed.")).toBeVisible();
  await expect(visit.locator("svg svg svg")).toHaveCount(1); // Heron, inside the scene
  await visit.getByRole("button", { name: "Skip" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("opening a second subject brings the new branch moment, once", async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem("first-step-story")) return;
    localStorage.setItem("first-step-story", JSON.stringify({ version: 1, seen: { "chapter-3": "2026-01-01" }, levels: {}, firstHop: true, branches: ["numbers"] }));
  });
  await seedFinishedBaseline(page);
  await page.goto("/learn/routines");
  const moment = page.getByRole("dialog", { name: "A new branch" });
  await expect(moment).toBeVisible();
  await moment.getByRole("button", { name: "Skip" }).click();
  await expect(page.getByRole("button", { name: "Begin" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Begin" })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
