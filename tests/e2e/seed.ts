import type { Page } from "@playwright/test";

const DOMAINS = ["routines", "focus", "reading", "numbers", "communication", "emotions", "digital"];

/**
 * Setup done and the baseline finished with "not sure" all the way down, as the app
 * saves it: every domain at "starting out", so Everyday routines is suggested first.
 */
export async function seedFinishedBaseline(page: Page) {
  const answers = DOMAINS.flatMap((d) => [3, 2, 1].map((n) => ({ itemId: `sample-${d}-${n}`, choice: "notSure", by: "hand", heardAgain: false })));
  await page.addInitScript((a) => {
    localStorage.setItem("first-step-settings", JSON.stringify({ onboarded: true }));
    localStorage.setItem("first-step-baseline", JSON.stringify({ version: 2, started: true, answers: a, resting: false, onBreak: false }));
  }, answers);
}
