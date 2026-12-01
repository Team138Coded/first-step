/*
 * README screenshots and the demo GIF. Usage: start the app (npm run build && npm run
 * start), then `npm run screenshots`. Writes docs/screenshots/*.png and docs/demo.gif.
 * Every screen is captured in a realistic state from seeded local data, never real data.
 */
import { chromium } from "@playwright/test";
import gifenc from "gifenc"; // CommonJS: named imports aren't available
const { GIFEncoder, applyPalette, quantize } = gifenc;
import { mkdirSync, writeFileSync } from "node:fs";
import { PNG } from "pngjs";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = "docs/screenshots";
mkdirSync(OUT, { recursive: true });

/** A lived-in week, so the path, caregiver view, and greeting have something to show. */
function seed() {
  const day = (ago) => {
    const d = new Date();
    d.setDate(d.getDate() - ago);
    return d.toLocaleDateString("en-CA");
  };
  localStorage.setItem("first-step-settings", JSON.stringify({ name: "Sam", onboarded: true }));
  localStorage.setItem(
    "first-step-learn",
    JSON.stringify({
      version: 1,
      warmupDone: true,
      mastery: { "animal-names": 0.8, "sun-and-rain": 0.75, "where-animals-live": 0.4, clouds: 0.3 },
      formats: { listen: 3 },
      lessons: {},
    }),
  );
  if (!localStorage.getItem("first-step-today-seeded")) {
    localStorage.setItem("first-step-today-seeded", "1");
    localStorage.setItem(
      "first-step-today",
      JSON.stringify({
        version: 1,
        day: day(1),
        done: {},
        finishedToday: [],
        steady: { breakfast: { level: 1, doneInARow: 0, smallerInARow: 0, lastActive: day(1) } },
        skips: { "pour-cereal": 2 },
        lastStarted: { breakfast: day(1) },
        history: { breakfast: [day(6), day(4), day(3), day(2), day(1)], teeth: [day(4), day(2)] },
      }),
    );
  }
}

const SHOTS = [
  { name: "today", path: "/today", ready: (p) => p.getByRole("button", { name: "I did it" }).waitFor() },
  {
    name: "learn",
    path: "/learn",
    ready: async (p) => {
      await p.getByRole("button", { name: "Start" }).click();
      await p.getByRole("button", { name: "Want to try one?" }).waitFor();
    },
  },
  { name: "path", path: "/path", ready: (p) => p.getByRole("button", { name: /comfortable$/ }).first().waitFor() },
  {
    name: "caregiver",
    path: "/caregiver",
    ready: async (p) => {
      await p.getByLabel("New PIN").fill("4821");
      await p.getByLabel("Same PIN again").fill("4821");
      await p.getByRole("button", { name: "Save PIN" }).click();
      await p.getByRole("button", { name: "Lock this view" }).waitFor();
    },
  },
  {
    name: "onboarding",
    path: "/onboarding",
    fresh: true,
    ready: async (p) => {
      for (const b of ["Let's start", "Next", "Next", "Next"]) await p.getByRole("button", { name: b }).click();
      await p.getByRole("button", { name: "I'm ready" }).waitFor();
    },
  },
  { name: "settings", path: "/settings", ready: (p) => p.getByRole("link", { name: "See a demo" }).waitFor() },
];

// Use the real GPU, so the paper stage renders live (software rendering shows the flat fallback).
const browser = await chromium.launch({ args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
for (const { width, height, scheme } of [
  { width: 390, height: 844, scheme: "light" },
  { width: 1280, height: 860, scheme: "dark" },
]) {
  for (const shot of SHOTS) {
    const page = await browser.newPage({ viewport: { width, height }, colorScheme: scheme, deviceScaleFactor: 1 });
    if (!shot.fresh) await page.addInitScript(seed);
    await page.goto(`${BASE}${shot.path}`);
    await shot.ready(page);
    await page.waitForTimeout(2500); // let the 3D stage load and the figures settle
    await page.screenshot({ path: `${OUT}/${shot.name}-${width}-${scheme}.png` });
    await page.close();
  }
}

// The demo GIF: every moment of the demo, held long enough to read.
const page = await browser.newPage({ viewport: { width: 720, height: 760 }, colorScheme: "light", deviceScaleFactor: 1 });
await page.goto(`${BASE}/demo`);
await page.getByRole("button", { name: "Next", exact: true }).waitFor();
const gif = GIFEncoder();
for (;;) {
  await page.waitForTimeout(1600); // the new figure rises in 0.7s
  const png = PNG.sync.read(await page.screenshot({ clip: { x: 0, y: 0, width: 720, height: 760 } }));
  const palette = quantize(png.data, 64);
  gif.writeFrame(applyPalette(png.data, palette), png.width, png.height, { palette, delay: 3200 });
  const next = page.getByRole("button", { name: "Next", exact: true });
  if (!(await next.isVisible())) break;
  await next.click();
}
gif.finish();
writeFileSync("docs/demo.gif", gif.bytes());
await browser.close();
console.log("Wrote docs/screenshots and docs/demo.gif");
