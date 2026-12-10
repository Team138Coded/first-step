import { expect, test, type Page } from "@playwright/test";
import animalNames from "../../src/data/lessons/animal-names.json" with { type: "json" };

/** Every check question in the Animal names lessons, mapped to the option that fits. */
const fitting = new Map(
  [...animalNames["1"], ...animalNames["2"]].map((idea) => [idea.check.question, idea.check.options[idea.check.answer]]),
);

const stones = (page: Page) => page.locator("main").getByRole("list").getByRole("listitem");

/** One whole lesson, trying every check and picking the option that fits. */
async function doLesson(page: Page) {
  await page.getByRole("button", { name: "Start", exact: true }).click();
  for (let i = 0; i < 4; i++) {
    await page.getByRole("button", { name: "Want to try one?" }).click();
    // The live region always holds the current line (a fading stone may still be in the DOM).
    let question = "";
    await expect
      .poll(async () => {
        const line = (await page.locator("[aria-live=polite]").innerText()).trim();
        question = [...fitting.keys()].find((q) => line.startsWith(q)) ?? "";
        return question !== "";
      })
      .toBe(true);
    const answer = fitting.get(question);
    await page.getByRole("button", { name: answer!, exact: true }).click();
    await page.getByRole("button", { name: /^(Next idea|Finish)$/ }).click();
  }
  await expect(page.getByText("That's today's lesson.").first()).toBeVisible();
}

test("the path grows as lessons are completed", async ({ page }) => {
  await page.goto("/path");
  await expect(stones(page)).toHaveCount(5);
  await expect(page.getByRole("button", { name: "Animal names, current" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Where animals live/ })).toHaveCount(0);

  await page.goto("/learn");
  await page.getByRole("button", { name: "Skip these" }).click();
  await doLesson(page);

  // One lesson in: Animal names is growing, but not yet comfortable, so its lantern isn't lit.
  await page.goto("/path");
  await expect(page.getByRole("button", { name: "Animal names, current" })).toBeVisible();
  await expect(page.getByRole("button", { name: /, lit$/ })).toHaveCount(0);
  await expect(stones(page)).toHaveCount(5);

  await page.goto("/learn");
  await doLesson(page);
  await expect(page.getByText("Since you know animal names well, want to see where animals live?", { exact: true })).toBeVisible();

  // Two lessons in: it's comfortable, and the doors it opened are on the path.
  await page.goto("/path");
  await expect(page.getByRole("button", { name: "Animal names, lit" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Where animals live, / })).toBeVisible();
  await expect(page.getByRole("button", { name: /^What animals eat, / })).toBeVisible();
  await expect(stones(page)).toHaveCount(7);
});

test("tapping a stone opens it, and its lesson is one tap away", async ({ page }) => {
  await page.goto("/path");
  const stone = page.getByRole("button", { name: "Sun and rain, ahead" });
  await expect(stone).toHaveAttribute("aria-expanded", "false");
  await stone.click();
  await expect(stone).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText("Want to learn about sun and rain?")).toBeVisible();

  await page.getByRole("button", { name: "Learn about sun and rain" }).click();
  await expect(page).toHaveURL(/\/learn$/);
  await page.getByRole("button", { name: "Skip these" }).click();
  await expect(page.locator("main .text-step").first()).toHaveText("Sun and rain");
});
