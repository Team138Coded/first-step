import { expect, test, type Page } from "@playwright/test";
import { fakeVoice } from "./fake-voice";

// Wren's movement on Today: idle acts, a hop on tap, a lean while listening, and none of it with less motion.
const wren = (page: Page) => page.locator("main svg[viewBox='0 0 200 200']").first();

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("first-step-settings", JSON.stringify({ onboarded: true, story: "off" })));
});

test("a tap makes Wren hop; she breathes and blinks while idle", async ({ page }) => {
  await page.goto("/today");
  await expect(page.getByRole("button", { name: "Done", exact: true })).toBeVisible();
  await expect(wren(page).locator(".wren-breathe")).toHaveCount(1);
  await expect(wren(page).locator(".wren-blink")).toHaveCount(1);
  await wren(page).click();
  const hop = wren(page).locator(".wren-hop");
  await expect(hop).toHaveCount(1);
  expect(await hop.evaluate((el) => getComputedStyle(el).animationName)).toBe("wren-hop");
  await expect(hop).toHaveCount(0); // one short act, then she settles
});

test("every few seconds she does one small thing on her own", async ({ page }) => {
  await page.clock.install();
  await page.goto("/today");
  await expect(page.getByRole("button", { name: "Done", exact: true })).toBeVisible();
  // Acts come 4 to 9 seconds apart; step the clock and look for one.
  let seen = 0;
  for (let ms = 0; ms < 12000 && !seen; ms += 250) {
    await page.clock.runFor(250);
    seen = await wren(page).locator(".wren-look, .wren-ruffle, .wren-hop").count();
  }
  expect(seen).toBe(1);
});

test("she leans in while the microphone is on", async ({ page }) => {
  await page.addInitScript(fakeVoice);
  await page.goto("/today");
  const talk = page.getByRole("button", { name: "Talk" });
  await talk.click();
  await expect(talk).toHaveAttribute("aria-pressed", "true");
  await expect(wren(page).locator(".wren-listen")).toHaveCount(1);
  await talk.click();
  await expect(wren(page).locator(".wren-listen")).toHaveCount(0);
});

test("with less motion nothing moves, even after a tap", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/today");
  await expect(page.getByRole("button", { name: "Done", exact: true })).toBeVisible();
  await expect(wren(page).locator(".wren-breathe, .wren-blink")).toHaveCount(0);
  await wren(page).click();
  const hop = wren(page).locator(".wren-hop");
  await expect(hop).toHaveCount(1);
  expect(await hop.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
});
