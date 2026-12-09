import { expect, test, type Page } from "@playwright/test";

const html = (page: Page) => page.locator("html");

test("the old welcome address opens setup", async ({ page }) => {
  await page.goto("/onboarding");
  await expect(page).toHaveURL(/\/setup$/);
});

test("settings change how the whole app looks and teaches", async ({ page }) => {
  await page.goto("/settings");
  // Settings apply once the page is live; wait for that before clicking.
  await expect(html(page)).toHaveAttribute("data-text-size", "usual");
  await page.getByRole("radio", { name: "More contrast" }).click();
  await expect(html(page)).toHaveAttribute("data-contrast", "more");
  await page.getByRole("radio", { name: "Less motion" }).click();
  await expect(html(page)).toHaveAttribute("data-motion", "less");

  // Secondary text becomes full ink under more contrast.
  const soft = await page.locator("main p").first().evaluate((el) => getComputedStyle(el).color);
  const ink = await page.locator("main h1").evaluate((el) => getComputedStyle(el).color);
  expect(soft).toBe(ink);

  await page.getByRole("radio", { name: "A picture in words" }).click();
  await page.goto("/learn");
  await page.getByRole("button", { name: "Skip these" }).click();
  await expect(page.getByText("A picture in words", { exact: true })).toBeVisible();
});

test("caregiver view: a PIN, then plain sentences with not a single number", async ({ page }) => {
  // A week of real-looking use, saved the way the app saves it.
  await page.addInitScript(() => {
    const day = (ago: number) => {
      const d = new Date();
      d.setDate(d.getDate() - ago);
      return d.toLocaleDateString("en-CA");
    };
    if (localStorage.getItem("first-step-today")) return;
    localStorage.setItem("first-step-settings", JSON.stringify({ name: "Sam", onboarded: true }));
    localStorage.setItem(
      "first-step-today",
      JSON.stringify({
        version: 2,
        day: day(0),
        done: {},
        finishedToday: [],
        lastStarted: { breakfast: day(0), teeth: day(2) },
        history: { breakfast: [day(5), day(4), day(3), day(1), day(0)], teeth: [day(4), day(2)] },
        // Breakfast starts one step further in; "Pour cereal" is shown as smaller steps.
        mvt: { breakfast: { level: 2, sigma: 0, fails: 0, lastSuccess: day(0) } },
        splits: { breakfast: ["pour-cereal"] },
        decay: {},
        skips: {},
        outcomes: {},
        hours: {},
        practice: {},
      }),
    );
    localStorage.setItem(
      "first-step-learn",
      JSON.stringify({ version: 1, warmupDone: true, mastery: { "animal-names": 0.8, clouds: 0.3 }, formats: { listen: 3 }, lessons: {} }),
    );
  });

  await page.goto("/settings");
  await page.getByRole("link", { name: "caregiver view" }).click();
  await expect(page).toHaveURL(/\/caregiver$/);

  await page.getByLabel("New PIN").fill("4821");
  await page.getByLabel("Same PIN again").fill("4812");
  await page.getByRole("button", { name: "Save PIN" }).click();
  await expect(page.getByText("The two PINs don't match. Type the same PIN twice.")).toBeVisible();
  await page.getByLabel("Same PIN again").fill("4821");
  await page.getByRole("button", { name: "Save PIN" }).click();

  const start = Date.now();
  await expect(page.getByRole("heading", { name: "How things are going for Sam" })).toBeFocused();
  for (const line of [
    "Sam has started making breakfast most days this week.",
    "Sam has started brushing teeth on some days this week.",
    "Making breakfast is getting easier: First Step now starts a little further along.",
    '"Pour cereal into the bowl" has felt big lately, so it comes in smaller pieces now.',
    "Sam knows animal names well.",
    "Sam is getting to know clouds.",
    "Sam seems to like learning through listening along best.",
  ]) {
    await expect(page.getByText(line, { exact: true })).toBeVisible();
  }
  expect(Date.now() - start).toBeLessThan(60_000);

  // No charts and no numbers: not one digit anywhere in the caregiver view.
  expect(await page.locator("main").innerText()).not.toMatch(/\d/);
  await expect(page.locator("main canvas, main svg[role=img], main progress, main meter")).toHaveCount(0);

  // Check-in windows, in words.
  await expect(page.getByText(/^Check-ins could be /)).toBeVisible();

  // Lock, then a wrong PIN gets a plain message and the right one opens it again.
  await page.getByRole("button", { name: "Lock this view" }).click();
  await page.getByLabel("PIN").fill("0000");
  await page.getByRole("button", { name: "Open" }).click();
  await expect(page.getByText("That PIN didn't match. Try again.")).toBeVisible();
  await page.getByLabel("PIN").fill("4821");
  await page.getByRole("button", { name: "Open" }).click();
  await expect(page.getByRole("heading", { name: "How things are going for Sam" })).toBeVisible();
});

// DESIGN.md 11: easy export and delete, kept in this browser only.
test("save a copy of my data, then delete it all after one plain question", async ({ page }) => {
  await page.goto("/today");
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await page.goto("/settings");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save a copy of my data" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("first-step-my-data.json");

  await page.getByRole("button", { name: "Delete all my data" }).click();
  await expect(page.getByRole("button", { name: "Keep my data" })).toBeFocused();
  await page.getByRole("button", { name: "Keep my data" }).click();
  expect(await page.evaluate(() => localStorage.getItem("first-step-today"))).not.toBeNull();

  await page.getByRole("button", { name: "Delete all my data" }).click();
  await page.getByRole("button", { name: "Yes, delete everything" }).click();
  await page.waitForURL((url) => url.pathname === "/" || url.pathname === "/onboarding" || url.pathname === "/setup");
  const left = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("first-step-") && k !== "first-step-theme"));
  expect(left).toEqual([]);
});
