import { expect, test } from "@playwright/test";
import { fakeVoice, said } from "./fake-voice";

/*
 * CLAUDE.md and PRODUCT.md: if a screen reader is running, the app does not speak by itself
 * with its own voice. The screen reader reads the same words from the live region instead.
 */
for (const screenReader of [false, true]) {
  test(`screen reader ${screenReader ? "on: the app voice stays quiet" : "off: the app voice reads the step"}`, async ({ page }) => {
    await page.addInitScript(fakeVoice);
    await page.addInitScript((sr) => localStorage.setItem("first-step-settings", JSON.stringify({ onboarded: true, speak: true, screenReader: sr })), screenReader);
    await page.goto("/today");
    await page.getByRole("button", { name: "Done", exact: true }).click();
    // A story moment would speak too: skip it so only the step's own words count.
    await page.getByRole("button", { name: "Skip" }).click();
    await page.waitForTimeout(800);
    const spoken = await said(page);
    if (screenReader) {
      expect(spoken).toEqual([]);
      await expect(page.locator("[aria-live=polite]", { hasText: /Your next step is/ })).toHaveCount(1);
    } else {
      expect(spoken.some((t) => /Your (first|next) step is/.test(t))).toBe(true);
    }
  });
}

test("reduced motion: Wren and the dusk scene hold still", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/today");
  await expect(page.getByRole("button", { name: "Done", exact: true })).toBeVisible();
  const moving = await page.evaluate(() =>
    document.getAnimations().filter((a) => a.playState === "running" && (a.effect as KeyframeEffect | null)?.getComputedTiming().iterations === Infinity).length,
  );
  expect(moving).toBe(0);
});
