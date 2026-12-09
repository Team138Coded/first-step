import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { seedChapter3Seen, seedFinishedBaseline, seedMathsWalk } from "./seed";

/*
 * Axe on every route, in light and dark, including the states people actually see:
 * a step on Today, a lesson idea and a check in Learn, an open stone on the path,
 * the caregiver view locked and open, and a moment of the demo.
 */

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

async function expectNoViolations(page: Page, where: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const summary = violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`);
  expect(summary, `axe on ${where}`).toEqual([]);
}

/** Wait until settings have applied, which proves the page is hydrated and interactive. */
async function ready(page: Page) {
  await expect(page.locator("html")).toHaveAttribute("data-text-size", /.+/);
}

const SCREENS: { name: string; visit: (page: Page) => Promise<void> }[] = [
  { name: "door", visit: async (p) => { await p.goto("/"); await expect(p.getByRole("button", { name: "Come in" })).toBeVisible(); } },
  ...["Do you use a screen reader?", "How do you like to use First Step?", "How should First Step sound?", "Moving scenes or still ones?", "Soft sounds", "Make reading easy", "How should Wren talk?", "Hide everything but the task?", "You're all set"].map((heading, i) => ({
    name: `setup: ${heading}`,
    visit: async (p: Page) => {
      await p.goto("/setup");
      await ready(p);
      for (let n = 0; n < i; n++) {
        const yes = p.getByRole("button", { name: /^(No|No, show everything|Next)$/ });
        await yes.first().click();
      }
      await expect(p.getByRole("heading", { name: heading })).toBeVisible();
    },
  })),
  { name: "baseline intro", visit: async (p) => { await p.goto("/baseline"); await expect(p.getByRole("button", { name: "Start" })).toBeVisible(); } },
  {
    name: "baseline question",
    visit: async (p) => {
      await seedChapter3Seen(p);
      await p.goto("/baseline");
      await p.getByRole("button", { name: "Start" }).click();
      await expect(p.getByRole("button", { name: "I need a break" })).toBeVisible();
    },
  },
  {
    name: "baseline rest",
    visit: async (p) => {
      await seedChapter3Seen(p);
      await p.goto("/baseline");
      await p.getByRole("button", { name: "Start" }).click();
      for (let n = 0; n < 3; n++) await p.getByRole("button", { name: "I'm not sure" }).click();
      await expect(p.getByRole("heading", { name: "Time for a rest" })).toBeVisible();
    },
  },
  { name: "where to start", visit: async (p) => { await seedFinishedBaseline(p); await p.goto("/subjects"); await expect(p.getByRole("button", { name: "Start Everyday routines and planning" })).toBeVisible(); } },
  { name: "lesson start", visit: async (p) => { await seedFinishedBaseline(p); await p.goto("/learn/routines"); await expect(p.getByRole("button", { name: "Begin" })).toBeVisible(); } },
  {
    name: "lesson try with an example",
    visit: async (p) => {
      await seedFinishedBaseline(p);
      await p.goto("/learn/routines");
      await p.getByRole("button", { name: "Begin" }).click();
      await p.getByRole("button", { name: "I'm ready to try" }).click();
      for (let n = 0; n < 4; n++) await p.getByRole("button", { name: "I'm not sure" }).click();
      await expect(p.getByText("Here's an example to help.")).toBeVisible();
    },
  },
  {
    name: "lesson stop point",
    visit: async (p) => {
      await seedFinishedBaseline(p);
      await p.goto("/learn/routines");
      await p.getByRole("button", { name: "Begin" }).click();
      await p.getByRole("button", { name: "I'm ready to try" }).click();
      for (let n = 0; n < 6; n++) await p.getByRole("button", { name: "I'm not sure" }).click();
      await expect(p.getByText("Next time: What comes first.")).toBeVisible();
    },
  },
  { name: "today", visit: async (p) => { await p.goto("/today"); await expect(p.getByRole("button", { name: "Done", exact: true })).toBeVisible(); } },
  {
    name: "today with why and help open",
    visit: async (p) => {
      await p.goto("/today");
      await p.getByRole("button", { name: "Why this step?" }).click();
      await p.getByRole("button", { name: "Help", exact: true }).click();
      await expect(p.getByRole("heading", { name: "What you can do" })).toBeVisible();
    },
  },
  {
    name: "story moment",
    visit: async (p) => {
      await p.goto("/today");
      await p.getByRole("button", { name: "Done", exact: true }).click();
      await expect(p.getByRole("dialog", { name: "A lantern warms" })).toBeVisible();
    },
  },
  { name: "welcome walk", visit: async (p) => { await seedFinishedBaseline(p); await p.goto("/learn/numbers"); await expect(p.getByRole("button", { name: "Start the walk" })).toBeVisible(); } },
  { name: "welcome walk question", visit: async (p) => { await seedMathsWalk(p, "asking"); await p.goto("/learn/numbers"); await expect(p.getByRole("button", { name: "I need a break" })).toBeVisible(); } },
  { name: "welcome walk results", visit: async (p) => { await seedMathsWalk(p, "done"); await p.goto("/learn/numbers"); await expect(p.getByRole("list", { name: "What Wren found" })).toBeVisible(); } },
  { name: "characters", visit: async (p) => { await p.goto("/characters"); await expect(p.getByRole("heading", { name: "Characters", level: 1 })).toBeVisible(); } },
  { name: "helper", visit: async (p) => { await p.goto("/helper"); await expect(p.getByRole("heading", { name: "The Helper", level: 1 })).toBeVisible(); } },
  {
    name: "helper check-in",
    visit: async (p) => {
      await p.clock.setFixedTime(new Date(2026, 11, 9, 10, 30));
      // A helper is set up (any saved PIN), added to whatever settings the test already seeds.
      await p.addInitScript(() => {
        const s = JSON.parse(localStorage.getItem("first-step-settings") ?? "{}");
        localStorage.setItem("first-step-settings", JSON.stringify({ ...s, pinHash: "a".repeat(64) }));
      });
      await p.goto("/today");
      await expect(p.getByRole("dialog", { name: /A friend at the foot of the tree|A check-in from your helper/ })).toBeVisible();
    },
  },
  { name: "first little job", visit: async (p) => { await p.goto("/first-hop"); await expect(p.getByRole("heading", { name: "Go to a window." })).toBeVisible(); } },
  { name: "tasks", visit: async (p) => { await p.goto("/tasks"); await expect(p.getByRole("heading", { name: "Your tasks" })).toBeVisible(); } },
  {
    name: "tasks with sharing open",
    visit: async (p) => {
      await p.goto("/tasks");
      await p.getByText("Share or add a task").click();
      await p.getByRole("button", { name: "Make a copy to share" }).click();
      await expect(p.getByRole("button", { name: "Copy", exact: true })).toBeVisible();
    },
  },
  { name: "chapter 3", visit: async (p) => { await p.goto("/baseline"); await expect(p.getByRole("dialog", { name: "Chapter 3: The Library Branch" })).toBeVisible(); } },
  { name: "more", visit: async (p) => { await p.goto("/more"); await expect(p.getByRole("link", { name: /Story gallery/ })).toBeVisible(); } },
  { name: "help", visit: async (p) => { await p.goto("/help"); await expect(p.getByRole("heading", { name: "Help" })).toBeVisible(); } },
  { name: "learn warm-up", visit: async (p) => { await p.goto("/learn"); await expect(p.getByRole("button", { name: "Skip these" })).toBeVisible(); } },
  {
    name: "learn idea and check",
    visit: async (p) => {
      await p.goto("/learn");
      await p.getByRole("button", { name: "Skip these" }).click();
      await p.getByRole("button", { name: "Start" }).click();
      await p.getByRole("button", { name: "Want to try one?" }).click();
      await expect(p.getByRole("button", { name: "Skip this one" })).toBeVisible();
    },
  },
  {
    name: "path with an open stone",
    visit: async (p) => {
      await p.goto("/path");
      await p.getByRole("button", { name: /^Clouds,/ }).click();
      await expect(p.getByRole("button", { name: "Learn about clouds" })).toBeVisible();
    },
  },
  { name: "settings", visit: async (p) => { await p.goto("/settings"); await ready(p); } },
  { name: "caregiver PIN", visit: async (p) => { await p.goto("/caregiver"); await ready(p); } },
  {
    name: "caregiver overview",
    visit: async (p) => {
      await p.goto("/caregiver");
      await ready(p);
      await p.getByLabel("New PIN").fill("4821");
      await p.getByLabel("Same PIN again").fill("4821");
      await p.getByRole("button", { name: "Save PIN" }).click();
      await expect(p.getByRole("button", { name: "Lock this view" })).toBeVisible();
    },
  },
  {
    name: "demo",
    visit: async (p) => {
      await p.goto("/demo");
      for (let i = 0; i < 8; i++) await p.getByRole("button", { name: "Next", exact: true }).click();
      await expect(p.locator("[aria-live=polite]")).toContainText("new piece");
    },
  },
  { name: "design system", visit: async (p) => { await p.goto("/design"); await ready(p); } },
];

for (const scheme of ["light", "dark"] as const) {
  test.describe(`${scheme} mode`, () => {
    test.use({ colorScheme: scheme });
    for (const screen of SCREENS) {
      test(`axe: ${screen.name}`, async ({ page }) => {
        await screen.visit(page);
        await page.waitForTimeout(400); // let crossfades settle so axe sees the final state
        await expectNoViolations(page, `${screen.name} (${scheme})`);
      });
    }
  });
}
