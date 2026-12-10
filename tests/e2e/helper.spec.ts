import { expect, test, type Page } from "@playwright/test";
import { fakeVoice, say } from "./fake-voice";

// Phase 4: the Helper (DESIGN.md 10, screen 6) and the helper's check-ins on Today (DESIGN.md 7.4).
// The default plan puts one check-in a day at ten in the morning, so the clock is fixed after it.
const PIN_HASH = "a".repeat(64); // any saved PIN means a helper is set up; this one is never typed
const WEDNESDAY_MORNING = new Date(2026, 11, 9, 10, 30);

async function seed(page: Page, settings: Record<string, unknown>) {
  await page.clock.setFixedTime(WEDNESDAY_MORNING);
  await page.addInitScript((s) => {
    if (!localStorage.getItem("first-step-settings")) localStorage.setItem("first-step-settings", JSON.stringify(s));
  }, settings);
}

test("More leads to the Helper: what they can see, the week's check-ins, and the Keeper's say", async ({ page }) => {
  await seed(page, { name: "Sam", onboarded: true, pinHash: PIN_HASH });
  await page.goto("/more");
  // A click that lands while the page is still hydrating can be lost (1 run in about 45), so try again.
  await expect(async () => {
    if (!/\/helper$/.test(page.url())) await page.getByRole("link", { name: /The Helper/ }).click({ timeout: 2000 });
    await expect(page).toHaveURL(/\/helper$/, { timeout: 2000 });
  }).toPass();
  await expect(page.getByRole("heading", { name: "The Helper", level: 1 })).toBeVisible();
  await expect(page.getByText("Check-ins could be every day at ten in the morning.")).toBeVisible();

  const learning = page.getByLabel("How my learning is going");
  await expect(learning).toBeChecked();
  await learning.uncheck();
  await page.getByLabel("Check-in times").uncheck();
  await expect(page.getByText("Check-ins are off. Your helper won't see any times.")).toBeVisible();
  // Words only, no numbers, on the Keeper's side too.
  expect(await page.locator("main").innerText()).not.toMatch(/\d/);

  // The caregiver view honours the choice.
  await page.reload();
  await expect(page.getByLabel("How my learning is going")).not.toBeChecked();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("first-step-settings")!).share);
  expect(saved).toEqual({ steps: true, learning: false, checkins: false });
});

test("the caregiver view shows only what the Keeper shares", async ({ page }) => {
  await seed(page, { name: "Sam", onboarded: true, share: { steps: true, learning: false, checkins: true } });
  await page.goto("/caregiver");
  await page.getByLabel("New PIN").fill("4821");
  await page.getByLabel("Same PIN again").fill("4821");
  await page.getByRole("button", { name: "Save PIN" }).click();
  const learning = page.getByRole("region", { name: "Learning" });
  await expect(learning.getByText("Sam chose not to share this for now.")).toBeVisible();
  await expect(page.getByRole("region", { name: "Check-ins" }).getByText(/^Check-ins could be /)).toBeVisible();
});

test("a check-in shows once on Today, and waving back is remembered for the helper", async ({ page }) => {
  await seed(page, { name: "Sam", onboarded: true, pinHash: PIN_HASH });
  await page.goto("/today");
  const moment = page.getByRole("dialog", { name: "A friend at the foot of the tree" });
  await expect(moment).toBeVisible();
  await expect(moment.getByText("A friend is waving from the foot of the tree. Would you like to wave back?")).toBeVisible();
  await expect(moment.getByRole("button", { name: "Wave back" })).toBeFocused();
  await moment.getByRole("button", { name: "Wave back" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  const checkins = await page.evaluate(() => JSON.parse(localStorage.getItem("first-step-story")!).checkins);
  expect(checkins.answer).toBe("wave");
  expect(checkins.shown).toHaveLength(1);

  // Once is enough: a reload does not ask again.
  await page.reload();
  await expect(page.getByRole("button", { name: "Done", exact: true })).toBeVisible();
  await page.waitForTimeout(500);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("story off: the check-in is in plain words, and Later leaves it waiting on Today", async ({ page }) => {
  await seed(page, { onboarded: true, story: "off", pinHash: PIN_HASH });
  await page.goto("/today");
  const moment = page.getByRole("dialog", { name: "A check-in from your helper" });
  await expect(moment).toBeVisible();
  await expect(moment.getByText("Sample story")).toHaveCount(0);
  await moment.getByRole("button", { name: "Later" }).click();
  await expect(page.getByText("Your helper's check-in is waiting.")).toBeVisible();
  await page.getByRole("button", { name: "Say hello" }).click();
  await expect(page.getByText("Your helper's check-in is waiting.")).toHaveCount(0);
});

test("Escape leaves a check-in waiting; Not now on Today closes it", async ({ page }) => {
  await seed(page, { onboarded: true, pinHash: PIN_HASH });
  await page.goto("/today");
  await expect(page.getByRole("dialog", { name: "A friend at the foot of the tree" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByText("Your helper's check-in is waiting.")).toBeVisible();
  await page.getByRole("button", { name: "Not now" }).last().click();
  await expect(page.getByText("Your helper's check-in is waiting.")).toHaveCount(0);
});

test("by voice: a check-in arrives while Today is open, and not now answers it", async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 9, 9, 55) });
  await page.addInitScript((h) => localStorage.setItem("first-step-settings", JSON.stringify({ onboarded: true, pinHash: h })), PIN_HASH);
  await page.addInitScript(fakeVoice);
  await page.goto("/today");
  await page.getByRole("button", { name: "Talk" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  // Today looks once a minute; six minutes on, the ten o'clock check-in is due.
  await page.clock.fastForward("06:00");
  await expect(page.getByRole("dialog", { name: "A friend at the foot of the tree" })).toBeVisible();
  await say(page, "not now");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const checkins = await page.evaluate(() => JSON.parse(localStorage.getItem("first-step-story")!).checkins);
  expect(checkins.answer).toBe("notNow");
});

test("no helper set up, or check-ins turned off: Today never shows one", async ({ page }) => {
  await seed(page, { onboarded: true });
  await page.goto("/today");
  await expect(page.getByRole("button", { name: "Done", exact: true })).toBeVisible();
  await page.waitForTimeout(500);
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.evaluate((h) => localStorage.setItem("first-step-settings", JSON.stringify({ onboarded: true, pinHash: h, share: { steps: true, learning: true, checkins: false } })), PIN_HASH);
  await page.reload();
  await expect(page.getByRole("button", { name: "Done", exact: true })).toBeVisible();
  await page.waitForTimeout(500);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
