import { expect, test, type Page } from "@playwright/test";

const stone = (page: Page) => page.locator("main .text-step").first();

// Answers wait past the 400ms double-tap guard, as a person would.
async function answer(page: Page, name: string) {
  await page.getByRole("button", { name, exact: true }).click();
  await page.waitForTimeout(450);
}

test("home opens the door on a first visit", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "First step." })).toBeVisible();
  await expect(page.getByRole("button", { name: "Come in" })).toBeVisible();
});

test("a full pass through Make breakfast, making one step smaller", async ({ page }) => {
  // Story moments are checked in story.spec; here they stay out of the way.
  await page.addInitScript(() => localStorage.setItem("first-step-settings", JSON.stringify({ story: "off" })));
  await page.goto("/today");
  const live = page.locator("[aria-live=polite]");

  // "Not now" moves between tasks with no comment until breakfast comes up.
  for (let i = 0; i < 4 && !(await stone(page).textContent())?.includes("Walk to the kitchen"); i++) {
    await answer(page, "Not now");
  }
  await expect(stone(page)).toContainText("Walk to the kitchen");

  await answer(page, "Make it smaller");
  await expect(stone(page)).toContainText("Stand up");
  await expect(live).toContainText("Let's make that smaller. Stand up.");
  await expect(page.getByText("Step 1 of 9")).toBeVisible();
  await answer(page, "Done");
  await expect(stone(page)).toContainText("Take one step toward the door");
  await answer(page, "Done");
  // The scheduler picks the easiest ready step: the bowl before the fridge.
  await expect(stone(page)).toContainText("Get a bowl");
  await answer(page, "Done");
  await expect(stone(page)).toContainText("Open the fridge");

  await answer(page, "Repeat");
  await expect(stone(page)).toContainText("Pull the fridge door open");

  await page.getByRole("button", { name: "Why this step?" }).click();
  await expect(page.getByText(/easiest thing to start right now|getting started on this one/)).toBeVisible();

  for (const step of ["Take out the milk", "Pour cereal into the bowl", "Pour in the milk", "Sit down and eat", "Put the bowl in the sink"]) {
    await answer(page, "Done");
    await expect(stone(page)).toContainText(step);
  }
  await answer(page, "Done");
  await expect(page.getByRole("heading", { name: "That's breakfast done." })).toBeVisible();
  await expect(page.getByRole("button", { name: "Another small thing" })).toBeFocused();

  // It remembers: a reload keeps the quiet done state.
  await page.reload();
  await expect(page.getByText("That's breakfast done.").first()).toBeVisible();
});
