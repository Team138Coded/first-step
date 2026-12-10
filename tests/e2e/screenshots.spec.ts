import { expect, test, type Page } from "@playwright/test";
import { seedChapter3Seen, seedFinishedBaseline, seedMathsWalk } from "./seed";

/*
 * The DESIGN.md 13 review gate: each Phase 3 screen at 375 and 1280 px, in light, dark and
 * high contrast. Off by default; run with SHOTS=1. Files go to docs/screenshots/phase-3/.
 */
test.skip(!process.env.SHOTS, "screenshots run only with SHOTS=1");

const MODES = [
  { name: "light", settings: { theme: "light" } },
  { name: "dark", settings: { theme: "dark" } },
  { name: "hc", settings: { contrast: "more" } },
] as const;

const SCREENS: { name: string; phase?: string; go: (p: Page) => Promise<void> }[] = [
  { name: "setup-chapter0", go: async (p) => { await p.goto("/setup"); await expect(p.getByRole("heading", { name: "Do you use a screen reader?" })).toBeVisible(); } },
  { name: "first-hop", go: async (p) => { await p.goto("/first-hop"); await expect(p.getByRole("heading", { name: "Go to a window." })).toBeVisible(); } },
  { name: "today-step", go: async (p) => { await p.goto("/today"); await expect(p.getByRole("button", { name: "Done", exact: true })).toBeVisible(); } },
  {
    name: "today-why-help",
    go: async (p) => {
      await p.goto("/today");
      await p.getByRole("button", { name: "Why this step?" }).click();
      await p.getByRole("button", { name: "Help", exact: true }).click();
    },
  },
  {
    name: "story-moment",
    go: async (p) => {
      await p.goto("/today");
      await p.getByRole("button", { name: "Done", exact: true }).click();
      await expect(p.getByRole("dialog")).toBeVisible();
    },
  },
  {
    name: "job-complete",
    go: async (p) => {
      await p.addInitScript(() => {
        const s = JSON.parse(localStorage.getItem("first-step-settings") || "{}");
        localStorage.setItem("first-step-settings", JSON.stringify({ ...s, story: "light" }));
      });
      await p.goto("/today");
      const done = p.getByRole("button", { name: "Done", exact: true });
      await done.waitFor();
      for (let i = 0; i < 40 && (await done.isVisible()); i++) {
        await done.click();
        await p.waitForTimeout(450);
      }
      await expect(p.getByRole("button", { name: "Another small thing" })).toBeVisible();
    },
  },
  { name: "tasks", go: async (p) => { await p.goto("/tasks"); await expect(p.getByRole("heading", { name: "Your tasks" })).toBeVisible(); } },
  { name: "helper", phase: "phase-4", go: async (p) => { await p.goto("/helper"); await expect(p.getByRole("heading", { name: "The Helper", level: 1 })).toBeVisible(); } },
  {
    name: "helper-checkin",
    phase: "phase-4",
    go: async (p) => {
      await p.clock.setFixedTime(new Date(2026, 11, 9, 10, 30));
      // A helper is set up (any saved PIN), added to whatever settings the test already seeds.
      await p.addInitScript(() => {
        const s = JSON.parse(localStorage.getItem("first-step-settings") ?? "{}");
        localStorage.setItem("first-step-settings", JSON.stringify({ ...s, pinHash: "a".repeat(64) }));
      });
      await p.goto("/today");
      await expect(p.getByRole("dialog", { name: "A friend at the foot of the tree" })).toBeVisible();
    },
  },
  { name: "walk-intro", phase: "phase-5", go: async (p) => { await seedFinishedBaseline(p); await p.goto("/learn/numbers"); await expect(p.getByRole("button", { name: "Start the walk" })).toBeVisible(); } },
  { name: "walk-question", phase: "phase-5", go: async (p) => { await seedMathsWalk(p, "asking"); await p.goto("/learn/numbers"); await expect(p.getByRole("button", { name: "I need a break" })).toBeVisible(); } },
  { name: "walk-results", phase: "phase-5", go: async (p) => { await seedMathsWalk(p, "done"); await p.goto("/learn/numbers"); await expect(p.getByRole("list", { name: "What Wren found" })).toBeVisible(); } },
  { name: "characters", phase: "phase-6", go: async (p) => { await p.goto("/characters"); await expect(p.getByRole("heading", { name: "Characters", level: 1 })).toBeVisible(); } },
  { name: "path", phase: "phase-7", go: async (p) => { await p.goto("/path"); await p.getByRole("button", { name: /^Animal names,/ }).click(); await expect(p.getByRole("button", { name: "Start it" })).toBeVisible(); } },
  { name: "welcome", phase: "phase-7", go: async (p) => { await p.goto("/"); await expect(p.getByRole("button", { name: "Come in" })).toBeVisible(); } },
  { name: "baseline-intro", phase: "phase-7", go: async (p) => { await seedChapter3Seen(p); await p.goto("/baseline"); await expect(p.getByRole("heading", { name: "Getting to know you" })).toBeVisible(); } },
  {
    name: "baseline-question",
    phase: "phase-7",
    go: async (p) => {
      await seedChapter3Seen(p);
      await p.goto("/baseline");
      await p.getByRole("button", { name: "Start" }).click();
      await expect(p.getByText("Sample question")).toBeVisible();
    },
  },
  { name: "subjects", phase: "phase-7", go: async (p) => { await seedFinishedBaseline(p); await p.goto("/subjects"); await expect(p.getByRole("heading", { level: 1 })).toBeVisible(); } },
  { name: "lesson-start", phase: "phase-7", go: async (p) => { await seedFinishedBaseline(p); await p.goto("/learn/routines"); await expect(p.getByRole("button", { name: "Begin" })).toBeVisible(); } },
  {
    name: "new-branch",
    phase: "phase-7",
    go: async (p) => {
      await p.addInitScript(() => {
        if (localStorage.getItem("first-step-story")) return;
        localStorage.setItem("first-step-story", JSON.stringify({ version: 1, seen: { "chapter-3": "2026-01-01" }, levels: {}, firstHop: true, branches: ["numbers"] }));
      });
      await seedFinishedBaseline(p);
      await p.goto("/learn/routines");
      await expect(p.getByRole("dialog", { name: "A new branch" })).toBeVisible();
    },
  },
  {
    name: "magpie-visit",
    phase: "phase-7",
    go: async (p) => {
      await p.addInitScript(() => {
        const day = new Date().toLocaleDateString("en-CA");
        const fresh = { done: {}, finishedToday: [], lastStarted: {}, mvt: {}, splits: {}, decay: {}, skips: {}, outcomes: {}, hours: {} };
        localStorage.setItem("first-step-today", JSON.stringify({ version: 2, day, ...fresh, practice: { "earlier/step": 80 } }));
        const seen = Object.fromEntries(["chapter-3", "chapter-4", "chapter-5", "chapter-6", "sparrow-visit", "heron-visit"].map((id) => [id, "2026-01-01"]));
        localStorage.setItem("first-step-story", JSON.stringify({ version: 1, seen, levels: {}, firstHop: true }));
      });
      await p.goto("/today");
      await expect(p.getByRole("dialog", { name: "A visit from Magpie" })).toBeVisible();
    },
  },
  {
    name: "lesson-idea",
    phase: "phase-7",
    go: async (p) => {
      await p.goto("/learn");
      await p.getByRole("button", { name: "Skip these" }).click();
      await p.getByRole("button", { name: "Start" }).click();
      await expect(p.getByRole("button", { name: "Want to try one?" })).toBeVisible();
    },
  },
  {
    name: "demo",
    phase: "phase-7",
    go: async (p) => {
      await p.goto("/demo");
      for (let i = 0; i < 3; i++) await p.getByRole("button", { name: "Next", exact: true }).click();
    },
  },
  { name: "chapter3", phase: "phase-6", go: async (p) => { await p.goto("/baseline"); await expect(p.getByRole("dialog", { name: "Chapter 3: The Library Branch" })).toBeVisible(); } },
  {
    name: "storm",
    phase: "phase-6",
    go: async (p) => {
      await p.addInitScript(() => {
        const day = new Date().toLocaleDateString("en-CA");
        const fresh = { done: {}, finishedToday: [], lastStarted: {}, mvt: {}, splits: {}, decay: {}, skips: {}, outcomes: {}, hours: {} };
        localStorage.setItem("first-step-today", JSON.stringify({ version: 2, day, ...fresh, practice: { "earlier/step": 20 } }));
      });
      await p.goto("/today");
      await expect(p.getByRole("dialog", { name: "Chapter 4: The Storm" })).toBeVisible();
    },
  },
  {
    name: "tasks-share",
    phase: "phase-6",
    go: async (p) => {
      await p.goto("/tasks");
      await p.getByText("Share or add a task").click();
      await p.getByRole("button", { name: "Make a copy to share" }).click();
      await expect(p.getByRole("button", { name: "Copy", exact: true })).toBeVisible();
    },
  },
  { name: "more", go: async (p) => { await p.goto("/more"); await expect(p.getByRole("heading", { name: "More" })).toBeVisible(); } },
];

for (const width of [375, 1280]) {
  for (const mode of MODES) {
    for (const screen of SCREENS) {
      test(`${screen.name} ${width} ${mode.name}`, async ({ page }) => {
        await page.setViewportSize({ width, height: width === 375 ? 812 : 900 });
        await page.addInitScript((s) => {
          if (!localStorage.getItem("first-step-settings")) localStorage.setItem("first-step-settings", JSON.stringify({ motion: "less", ...s }));
          if ("theme" in s) localStorage.setItem("first-step-theme", s.theme as string);
        }, mode.settings);
        await screen.go(page);
        await page.waitForTimeout(500);
        await page.screenshot({ path: `docs/screenshots/${screen.phase ?? "phase-3"}/${screen.name}-${width}-${mode.name}.png`, fullPage: true });
      });
    }
  }
}
