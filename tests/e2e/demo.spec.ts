import { expect, test, type Page } from "@playwright/test";

const line = (page: Page) => page.locator("[aria-live=polite]");
const pathStones = (page: Page) => page.getByRole("region", { name: "Sam's path" }).getByRole("listitem");

test("?demo=1 opens the demo from anywhere", async ({ page }) => {
  await page.goto("/?demo=1");
  await expect(page).toHaveURL(/\/demo$/);
  await page.goto("/today?demo=1");
  await expect(page).toHaveURL(/\/demo$/);
});

test("Settings has a way into the demo", async ({ page }) => {
  await page.goto("/settings");
  await page.getByRole("link", { name: "See a demo" }).click();
  await expect(page).toHaveURL(/\/demo$/);
});

test("the demo shows a week of adaptation, one quiet line at a time", async ({ page }) => {
  await page.goto("/demo");
  await expect(line(page)).toContainText("one small first step, not a list");
  await expect(page.getByText("Walk to the kitchen", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Back" })).toHaveCount(0);
  const startStones = await pathStones(page).count();

  const seen: string[] = [];
  const next = page.getByRole("button", { name: "Next", exact: true });
  while (await next.isVisible()) {
    await next.click();
    seen.push(await line(page).innerText());
    expect(await page.locator("main").innerText()).not.toMatch(/\d/); // no numbers anywhere
  }

  const at = (text: string) => seen.findIndex((l) => l.includes(text));
  // The four changes the demo exists to show, in order.
  expect(at("comes back in smaller pieces")).toBeGreaterThan(-1);
  expect(at("three days in a row")).toBeGreaterThan(at("comes back in smaller pieces"));
  expect(at("knows animal names well")).toBeGreaterThan(at("three days in a row"));
  expect(at("A new piece appears")).toBeGreaterThan(at("knows animal names well"));
  expect(at("No guilt")).toBeGreaterThan(at("A new piece appears"));

  // The path grew: animal names is comfortable, and where animals live has appeared.
  expect(await pathStones(page).count()).toBeGreaterThan(startStones);
  await expect(pathStones(page).filter({ hasText: "Where animals live" })).toHaveCount(1);
  await expect(pathStones(page).filter({ hasText: "Animal names" })).toContainText("comfortable");

  // Back and Start over work, and the demo never touched saved data.
  await page.getByRole("button", { name: "Back" }).click();
  await expect(line(page)).toContainText("No guilt");
  await page.getByRole("button", { name: "Start over" }).click();
  await expect(line(page)).toContainText("one small first step, not a list");
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("first-step-today") || k.startsWith("first-step-learn")))).toEqual([]);
});

test("the last moment invites the visitor to try it", async ({ page }) => {
  await page.goto("/demo");
  const next = page.getByRole("button", { name: "Next", exact: true });
  while (await next.isVisible()) await next.click();
  await page.getByRole("button", { name: "Try it yourself" }).click();
  await expect(page).toHaveURL(/\/setup$/);
});
