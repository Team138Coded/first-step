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
  await answer(page, "I did it");
  await expect(stone(page)).toContainText("Take one step toward the door");
  await answer(page, "I did it");
  await expect(stone(page)).toContainText("Open the fridge");

  await answer(page, "Say it again");
  await expect(stone(page)).toContainText("Pull the fridge door open");

  for (const step of ["Get a bowl", "Take out the milk", "Pour cereal into the bowl", "Pour in the milk", "Sit down and eat", "Put the bowl in the sink"]) {
    await answer(page, "I did it");
    await expect(stone(page)).toContainText(step);
  }
  await answer(page, "I did it");
  await expect(page.getByText("That's breakfast done.").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Find a next step" })).toBeFocused();

  // It remembers: a reload keeps the quiet done state.
  await page.reload();
  await expect(page.getByText("That's breakfast done.").first()).toBeVisible();
});
