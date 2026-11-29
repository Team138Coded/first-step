import { expect, test, type Page } from "@playwright/test";

const html = (page: Page) => page.locator("html");

test("onboarding: name, voice speed, text size, then one example step", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/onboarding$/);
  await expect(html(page)).toHaveAttribute("data-text-size", "usual");
  await page.getByRole("button", { name: "Let's start" }).click();

  await expect(page.getByRole("heading", { name: "What should First Step call you?" })).toBeFocused();
  await page.getByLabel(/Your name/).fill("Sam");
  await page.getByRole("button", { name: "Next" }).click();

  await expect(page.getByRole("heading", { name: "How fast should First Step talk?" })).toBeVisible();
  await expect(page.getByText("Voice speed: Usual")).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();

  await page.getByRole("radio", { name: "Large", exact: true }).click();
  await expect(html(page)).toHaveAttribute("data-text-size", "large");
  await page.getByRole("button", { name: "Next" }).click();

  await expect(page.getByText("Open the fridge", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "I'm ready" }).click();

  await expect(page).toHaveURL(/\/today$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(", Sam");

  // From now on, home goes straight to Today, and the text size is applied before paint.
  await page.goto("/");
  await expect(page).toHaveURL(/\/today$/);
  await expect(html(page)).toHaveAttribute("data-text-size", "large");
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
        version: 1,
        day: day(0),
        done: {},
        finishedToday: [],
        steady: { breakfast: { level: 1, doneInARow: 0, smallerInARow: 0 } },
        skips: { "pour-cereal": 2 },
        lastStarted: { breakfast: day(0), teeth: day(2) },
        history: { breakfast: [day(5), day(4), day(3), day(1), day(0)], teeth: [day(4), day(2)] },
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
  await expect(page.getByText(/^Check-ins could be at /)).toBeVisible();

  // Lock, then a wrong PIN gets a plain message and the right one opens it again.
  await page.getByRole("button", { name: "Lock this view" }).click();
  await page.getByLabel("PIN").fill("0000");
  await page.getByRole("button", { name: "Open" }).click();
  await expect(page.getByText("That PIN didn't match. Try again.")).toBeVisible();
  await page.getByLabel("PIN").fill("4821");
  await page.getByRole("button", { name: "Open" }).click();
  await expect(page.getByRole("heading", { name: "How things are going for Sam" })).toBeVisible();
});
