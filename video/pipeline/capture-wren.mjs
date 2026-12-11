// Wren's five moods, taken from the running app's character sheet (the real drawing, not a copy),
// with the theme colours written in, so the video uses her exactly as the app draws her.
import { chromium } from "@playwright/test";
import { writeFileSync, mkdirSync } from "node:fs";
const base = process.argv[2] ?? "http://localhost:3001";
const out = new URL("../hf/assets/", import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ colorScheme: "light" });
await page.goto(`${base}/characters`);
const got = await page.evaluate(() => {
  const css = getComputedStyle(document.documentElement);
  return ["calm", "curious", "cheering", "worried", "sleepy"].map((mood) => {
    const svg = document.querySelector(`svg[aria-label="Wren, ${mood}"]`).cloneNode(true);
    svg.querySelectorAll("*").forEach((el) => el.removeAttribute("class"));
    svg.removeAttribute("class");
    let html = svg.outerHTML.replace(/var\((--[a-z-]+)\)/g, (_, v) => css.getPropertyValue(v).trim() || "#000");
    return { mood, html: html.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"') };
  });
});
for (const { mood, html } of got) writeFileSync(`${out}wren-${mood}.svg`, html);
console.log(got.map((g) => `${g.mood} ${g.html.length}`).join(", "));
await browser.close();
