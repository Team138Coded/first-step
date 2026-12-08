import { expect, test, type Page } from "@playwright/test";
import maths from "../../src/data/curriculum/numbers.json" with { type: "json" };
import { fakeVoice, say } from "./fake-voice";
import { seedFinishedBaseline } from "./seed";

/*
 * Phase 5: Wren's Welcome Walk for Basic maths (SAMPLE content), end to end.
 * The learner here knows counting and adding but not money. Fitting answers come from
 * src/data/curriculum/numbers.json, looked up by the question on screen.
 */

const SCORE_LIKE = /\d|\bscore\b|\bpoints?\b|\bcorrect\b|\bwrong\b|\bincorrect\b|\bmarks? (?!here)|\bgrade\b/i;
const heading = (page: Page, name: string | RegExp) => page.getByRole("heading", { level: 1, name });
const saved = (page: Page, key: string) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? "null"), key);

const questions = maths.units.flatMap((u) =>
  u.lessons.flatMap((l) => l.tries.map((t) => ({ lessonId: l.id, prompt: t.prompt.text, fits: t.options[t.fits[0]].text, other: t.options[t.fits[0] === 0 ? 1 : 0].text }))),
);
const knowsMoney = (lessonId: string) => !/coins|change/.test(lessonId);

/** Answer every question on screen by `knows` until the results; take each rest. Returns how many were asked. */
async function walkTo(page: Page, knows: (lessonId: string) => boolean) {
  let asked = 0;
  for (let guard = 0; guard < 30; guard++) {
    const h = (await page.getByRole("heading", { level: 1 }).innerText()).trim();
    if (h === "That's the end of the walk") return asked;
    if (h === "Time for a rest") {
      await page.getByRole("button", { name: "Carry on" }).click();
      await expect(heading(page, "Time for a rest")).toHaveCount(0);
      continue;
    }
    const q = questions.find((x) => x.prompt === h);
    if (!q) throw new Error(`Unknown question: ${h}`);
    await expect(page.getByText("Sample question")).toBeVisible();
    await page.getByRole("group", { name: "Answers" }).getByRole("button", { name: knows(q.lessonId) ? q.fits : q.other, exact: true }).click();
    asked++;
    await expect(heading(page, h)).toHaveCount(0);
  }
  throw new Error("The walk never ended");
}

test.beforeEach(async ({ page }) => {
  await seedFinishedBaseline(page);
});

test("Basic maths: the walk, plain-word results, the personalised path, and the first lesson", async ({ page }) => {
  await page.goto("/subjects");
  await page.getByText("Other subjects").click(); // suggestions never lock: every subject is one step away
  await page.getByRole("button", { name: "Start Numbers and money" }).click();
  await expect(page).toHaveURL(/\/learn\/numbers$/);

  // The intro: literal words on the sheet, Wren's line in her bubble.
  await expect(heading(page, "Wren's Welcome Walk")).toBeVisible();
  await expect(page.getByText("Let's walk along the branch. I'm just curious what you know. There are no marks.")).toBeVisible();
  await expect(page.getByText(/Nothing here is marked\./)).toBeVisible();
  await expect(page.getByText("Sample questions. They haven't been checked by a teacher yet.")).toBeVisible();
  await page.getByRole("button", { name: "Start the walk" }).click();

  // Pausable: two answers, leave, come back to the same place.
  const first = (await page.getByRole("heading", { level: 1 }).innerText()).trim();
  const q = questions.find((x) => x.prompt === first)!;
  await page.getByRole("button", { name: q.fits, exact: true }).click();
  await expect(heading(page, first)).toHaveCount(0);
  const second = (await page.getByRole("heading", { level: 1 }).innerText()).trim();
  await page.reload();
  await expect(heading(page, second)).toBeVisible();
  expect((await saved(page, "first-step-walks")).walks.numbers.asked).toBe(1);

  const asked = 1 + (await walkTo(page, knowsMoney));
  expect(asked).toBeLessThanOrEqual(12);

  // Results: words only, in the order they'll be taught.
  await expect(heading(page, "That's the end of the walk")).toBeFocused();
  const found = page.getByRole("list", { name: "What Wren found" });
  const items = found.getByRole("listitem");
  await expect(items).toHaveCount(8);
  await expect(items.nth(0)).toHaveText(/Counting coins\s*Let's learn this next\./);
  await expect(items.nth(1)).toHaveText(/Paying and change\s*Coming later\./);
  await expect(found.getByText("You already know this.")).toHaveCount(6);
  expect(await page.locator("main").innerText()).not.toMatch(SCORE_LIKE);

  // The path starts where the walk found: the first lesson not known yet.
  await page.getByRole("button", { name: "Start learning: Counting coins" }).click();
  await expect(heading(page, "Counting coins")).toBeFocused();
  await expect(page.getByText(/^Sample lesson\./)).toBeVisible();
  const course = (await saved(page, "first-step-courses")).courses.numbers;
  expect(course.known).toHaveLength(6);
  expect(course.known).not.toContain("numbers-7-counting-coins");

  // A lesson with more than one way to explain: two answers that don't fit bring a smaller step.
  await page.getByRole("button", { name: "Begin" }).click();
  await page.getByRole("button", { name: "I'm ready to try" }).click();
  await page.getByRole("button", { name: "I'm not sure" }).click();
  await expect(page.getByText("Let's try another one.")).toBeVisible();
  await page.getByRole("button", { name: "I'm not sure" }).click();
  await expect(page.getByText("Here's a smaller step to help.")).toBeVisible();
});

test("I need a break is always there; skipping starts at the beginning", async ({ page }) => {
  await page.goto("/learn/numbers");
  await page.getByRole("button", { name: "Start the walk" }).click();
  await page.getByRole("button", { name: "I need a break" }).click();
  await expect(heading(page, "Take your time")).toBeFocused();
  await expect(page.getByText("Your place is saved. Come back whenever you're ready, even another day.")).toBeVisible();
  await page.getByRole("button", { name: "Carry on" }).click();
  await expect(page.getByText("Sample question")).toBeVisible();

  // A fresh course: skip the walk.
  await page.goto("/learn/reading");
  await expect(heading(page, "Wren's Welcome Walk")).toBeVisible();
  await page.getByRole("button", { name: "Skip it and start at the beginning" }).click();
  await expect(heading(page, "First sounds")).toBeVisible();
});

test("someone just starting: four questions, a rest, and the first lesson is next", async ({ page }) => {
  await page.goto("/learn/numbers");
  await page.getByRole("button", { name: "Start the walk" }).click();
  let restSeen = false;
  for (let guard = 0; guard < 30; guard++) {
    const h = (await page.getByRole("heading", { level: 1 }).innerText()).trim();
    if (h === "That's the end of the walk") break;
    if (h === "Time for a rest") {
      restSeen = true;
      await expect(page.getByText("That's a few questions done. Rest as long as you like.")).toBeVisible();
      await page.getByRole("button", { name: "Carry on" }).click();
    } else await page.getByRole("button", { name: "I'm not sure" }).click();
    await expect(heading(page, h)).toHaveCount(0);
  }
  expect(restSeen).toBe(true);
  const items = page.getByRole("list", { name: "What Wren found" }).getByRole("listitem");
  await expect(items.nth(0)).toHaveText(/Counting to five\s*Let's learn this next\./);
  await expect(page.getByText("You already know this.")).toHaveCount(0);
});

test("by voice: start, an answer, a break, and carry on", async ({ page }) => {
  await page.addInitScript(fakeVoice);
  await page.goto("/learn/numbers");
  await page.getByRole("button", { name: "Talk" }).click();
  await say(page, "start");
  await expect(page.getByText("Sample question")).toBeVisible();
  const h = (await page.getByRole("heading", { level: 1 }).innerText()).trim();
  await say(page, questions.find((x) => x.prompt === h)!.fits);
  await expect(heading(page, h)).toHaveCount(0);
  await say(page, "I need a break");
  await expect(heading(page, "Take your time")).toBeVisible();
  await say(page, "carry on");
  await expect(page.getByText("Sample question")).toBeVisible();
  expect((await saved(page, "first-step-walks")).walks.numbers.asked).toBe(1);
});

test("story off: no bubble, the same plain words", async ({ page }) => {
  await page.addInitScript(() => {
    const s = JSON.parse(localStorage.getItem("first-step-settings") ?? "{}");
    localStorage.setItem("first-step-settings", JSON.stringify({ ...s, story: "off" }));
  });
  await page.goto("/learn/numbers");
  await expect(heading(page, "Wren's Welcome Walk")).toBeVisible();
  await expect(page.getByText(/^Let's walk along the branch/)).toHaveCount(0);
  await expect(page.getByText(/Nothing here is marked\./)).toBeVisible();
});
