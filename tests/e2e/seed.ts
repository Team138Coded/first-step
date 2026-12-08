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

const MATHS = ["count-to-five", "count-to-ten", "more-and-fewer", "add-within-five", "take-away-within-five", "add-within-ten", "counting-coins", "paying-and-change"].map(
  (s, i) => `numbers-${i + 1}-${s}`,
);

/**
 * The baseline finished, and Wren's Welcome Walk for Basic maths either just started
 * ("asking") or finished by someone who knows counting and adding but not money ("done").
 */
export async function seedMathsWalk(page: Page, at: "asking" | "done") {
  await seedFinishedBaseline(page);
  const knowledge = Object.fromEntries(MATHS.map((id) => [id, at === "asking" ? "unresolved" : /coins|change/.test(id) ? "unknown" : "known"]));
  const walk = { version: 1, started: true, knowledge, answers: {}, current: null, asked: at === "asking" ? 0 : 10, sinceRest: 2, resting: false, finished: false };
  await page.addInitScript((w) => localStorage.setItem("first-step-walks", JSON.stringify({ version: 1, walks: { numbers: w } })), walk);
}
