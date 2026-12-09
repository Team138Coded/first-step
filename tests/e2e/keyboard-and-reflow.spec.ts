import { expect, test, type Page } from "@playwright/test";
import { seedFinishedBaseline } from "./seed";

const ROUTES = ["/", "/setup", "/baseline", "/subjects", "/learn/routines", "/today", "/learn", "/path", "/settings", "/caregiver", "/demo", "/design", "/tasks", "/more", "/help", "/story", "/first-hop", "/helper", "/learn/numbers", "/characters"];
/** Routes that open only once the baseline is done. */
const AFTER_BASELINE = ["/subjects", "/learn/routines", "/learn/numbers"];

async function ready(page: Page) {
  await expect(page.locator("html")).toHaveAttribute("data-text-size", /.+/);
  await page.waitForTimeout(300);
}

/** Tab until the named control has focus, then press Enter (or Space for radios). */
async function activate(page: Page, name: string | RegExp, key = "Enter") {
  for (let i = 0; i < 40; i++) {
    const focused = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      return el ? el.getAttribute("aria-label") ?? el.textContent?.trim() ?? "" : "";
    });
    if (typeof name === "string" ? focused === name : name.test(focused)) break;
    await page.keyboard.press("Tab");
  }
  await page.keyboard.press(key);
  await page.waitForTimeout(450);
}

test.describe("keyboard only", () => {
  test("a whole lesson in Learn", async ({ page }) => {
    await page.goto("/learn");
    await ready(page);
    await activate(page, "Skip these");
    await expect(page.getByRole("button", { name: "Start" })).toBeFocused();
    await page.keyboard.press("Enter");
    for (let i = 0; i < 4; i++) {
      await expect(page.getByRole("button", { name: "Want to try one?" })).toBeFocused();
      await page.keyboard.press("Enter");
      // Focus lands on the first option; answer with it, then go on.
      await page.waitForTimeout(300);
      await page.keyboard.press("Enter");
      await expect(page.getByRole("button", { name: /^(Next idea|Finish)$/ })).toBeFocused();
      await page.keyboard.press("Enter");
      await page.waitForTimeout(300);
    }
    await expect(page.getByText("That's today's lesson.").first()).toBeVisible();
  });

  test("opening a stone on the path and starting its lesson", async ({ page }) => {
    await page.goto("/path");
    await ready(page);
    await activate(page, /^Clouds,/);
    await expect(page.getByRole("button", { name: /^Clouds,/ })).toHaveAttribute("aria-expanded", "true");
    await activate(page, "Learn about clouds");
    await expect(page).toHaveURL(/\/learn$/);
  });

  test("changing a setting with arrow keys", async ({ page }) => {
    await page.goto("/settings");
    await ready(page);
    // Tab until focus is inside the Text size group ("Usual" also names a Contrast choice).
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press("Tab");
      if (await page.evaluate(() => !!document.activeElement?.closest('[aria-label="Text size"]'))) break;
    }
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("radio", { name: "Large", exact: true })).toBeFocused();
    await page.keyboard.press("Space");
    await expect(page.locator("html")).toHaveAttribute("data-text-size", "large");
  });
});

for (const route of ROUTES) {
  test(`${route}: every tab stop shows a visible 3px focus ring`, async ({ page }) => {
    if (AFTER_BASELINE.includes(route)) await seedFinishedBaseline(page);
    await page.goto(route);
    await ready(page);
    const seen = new Set<string>();
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press("Tab");
      const ring = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body) return null;
        const cs = getComputedStyle(el);
        return { id: el.outerHTML.slice(0, 80), style: cs.outlineStyle, width: parseFloat(cs.outlineWidth) };
      });
      if (!ring || seen.has(ring.id)) continue;
      seen.add(ring.id);
      expect(ring.style, ring.id).not.toBe("none");
      expect(ring.width, ring.id).toBeGreaterThanOrEqual(3);
    }
    expect(seen.size).toBeGreaterThan(0);
  });

  test(`${route}: every control is at least 48px tall`, async ({ page }) => {
    if (AFTER_BASELINE.includes(route)) await seedFinishedBaseline(page);
    await page.goto(route);
    await ready(page);
    const small = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("button, a[href], select, input:not([type=checkbox]):not([type=range]), [role=radio], label:has(input[type=checkbox])")]
        .filter((el) => el.offsetParent !== null && !el.classList.contains("sr-only"))
        .map((el) => ({ el: el.outerHTML.slice(0, 70), h: el.getBoundingClientRect().height }))
        .filter((c) => c.h < 47.5),
    );
    expect(small).toEqual([]);
  });

  test(`${route}: fits 320px wide with text at 200%`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    if (AFTER_BASELINE.includes(route)) await seedFinishedBaseline(page);
    await page.goto(route);
    await ready(page);
    await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
    await page.waitForTimeout(200);
    // Main scrolls on its own, so check it as well as the page.
    expect(await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.getElementById("main")!.scrollWidth))).toBeLessThanOrEqual(320);
  });
}
