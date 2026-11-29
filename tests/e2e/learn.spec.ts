import { expect, test, type Page } from "@playwright/test";

// Learn must never look like marking. These words and shapes never appear on screen.
const SCORE_LIKE = /\d+\s*%|\bscore\b|\bpoints?\b|\bcorrect\b|\bwrong\b|\bincorrect\b|\btest\b|\d+\s*\/\s*\d+|\bgrade\b/i;

async function expectNoScore(page: Page) {
  const text = await page.locator("main").innerText();
  expect(text).not.toMatch(SCORE_LIKE);
}

async function tap(page: Page, name: string) {
  await page.getByRole("button", { name, exact: true }).click();
}

test.describe("the lesson API", () => {
  test("serves a hand-written lesson when there is no key", async ({ request }) => {
    const res = await request.get("/api/lesson?topic=clouds&level=1&format=story");
    expect(res.ok()).toBe(true);
    const body = await res.json();
    expect(body).toMatchObject({ source: "fallback", level: 1, format: "story" });
    expect(body.lesson.ideas).toHaveLength(4);
  });

  test("says truthfully which level and format it used", async ({ request }) => {
    const body = await (await request.get("/api/lesson?topic=counting-to-10&level=3&format=game")).json();
    expect(body).toMatchObject({ source: "fallback", level: 2, format: "story" });
  });

  test("turns away anything it doesn't know", async ({ request }) => {
    for (const query of ["topic=ghost&level=1&format=story", "topic=clouds&level=7&format=story", "topic=clouds&level=1&format=essay", ""]) {
      expect((await request.get(`/api/lesson?${query}`)).status()).toBe(400);
    }
  });
});

test("Learn: getting to know you, then a whole lesson, with no score anywhere", async ({ page }) => {
  await page.goto("/learn");

  // Getting to know you: three playful questions, with no right or wrong response.
  await expect(page.getByText("Getting to know you.")).toBeVisible();
  await tap(page, "A fish");
  await expect(page.getByText("Picture three apples in a bowl. How many apples is that?", { exact: true })).toBeVisible();
  await expectNoScore(page);
  await tap(page, "Two"); // not the answer that fits, and nothing on screen says so
  await expect(page.getByText("What falls from grey clouds?", { exact: true })).toBeVisible();
  await tap(page, "Rain");

  // Animal names felt familiar, so its door is open: the first lesson is the next easy topic.
  await expect(page.getByRole("button", { name: "Start" })).toBeFocused();
  const topic = await page.locator("main .text-step").first().innerText();
  expect(topic.length).toBeGreaterThan(0);
  await tap(page, "A different way to learn");
  await expect(page.getByText("Listen along", { exact: true })).toBeVisible();
  await tap(page, "Start");

  // Four ideas, one at a time.
  for (let i = 0; i < 4; i++) {
    await expect(page.getByText(`Idea ${i + 1} of 4`)).toBeAttached();
    await expect(page.getByRole("button", { name: "Read it to me" })).toBeVisible();
    if (i === 0) {
      const before = await page.locator("main .text-step").first().innerText();
      await tap(page, "Another way");
      await expect(page.locator("main .text-step").first()).not.toHaveText(before);
    }
    if (i === 3) {
      await tap(page, "Next idea"); // skipping the check is fine too
      break;
    }
    await tap(page, "Want to try one?");
    await expect(page.getByText("Want to try one?")).toBeVisible();
    await expectNoScore(page);
    await page.locator("main [class*=flex-col] button").first().click();
    await expect(page.getByRole("button", { name: /Next idea|Finish/ })).toBeVisible();
    await expectNoScore(page);
    await tap(page, "Next idea");
  }

  await expect(page.getByText("That's today's lesson.").first()).toBeVisible();
  await expectNoScore(page);
});

test("a reply that doesn't fit says 'Let's look at it another way', never 'wrong'", async ({ page }) => {
  await page.goto("/learn");
  await tap(page, "Skip these");
  await tap(page, "Start");
  await tap(page, "Want to try one?");
  await expect(page.getByText("Which one says woof?", { exact: true })).toBeVisible();
  await tap(page, "A cat");
  await expect(page.getByText("Let's look at it another way.")).toBeVisible();
  await expect(page.locator("main .text-step").first()).toContainText("A dog is an animal.");
  await expectNoScore(page);
});
