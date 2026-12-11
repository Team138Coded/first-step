// One-off: walk the Today flow on the running app and print each step, to write the script from.
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";
const base = process.argv[2] ?? "http://localhost:3001";
const fake = readFileSync(new URL("./fake-voice.js", import.meta.url), "utf8");
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.clock.setFixedTime(new Date("2026-12-14T09:00:00"));
await page.addInitScript(() => localStorage.setItem("first-step-settings", JSON.stringify({ onboarded: true, story: "off" })));
await page.addInitScript(fake);
await page.goto(base + "/today");
const stone = page.locator("main .text-step").first();
await page.getByRole("button", { name: "Done", exact: true }).waitFor();
const show = async (label) => {
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem("first-step-today") ?? "null"));
  console.log(label, "->", (await stone.innerText()).trim(), "| current", JSON.stringify(st?.current));
};
await show("open");
for (const b of ["Not now", "Make it smaller", "Done", "Done", "Done", "Done", "Done"]) { await page.getByRole("button", { name: b, exact: true }).click(); await page.waitForTimeout(500); await show(b); }
console.log(JSON.stringify(await page.evaluate(() => JSON.parse(localStorage.getItem("first-step-today"))), null, 0).slice(0, 1500));
await browser.close();
