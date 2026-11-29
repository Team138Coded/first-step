/*
 * Lighthouse accessibility audit on every route. Usage: start the app (npm run build
 * && npm run start), then `npm run lighthouse`. Uses Playwright's Chromium, so no
 * separate Chrome install is needed. Exits non-zero if any route scores below 100.
 */
import { chromium } from "@playwright/test";
import * as chromeLauncher from "chrome-launcher";
import lighthouse from "lighthouse";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const ROUTES = ["/onboarding", "/today", "/learn", "/path", "/settings", "/caregiver", "/demo", "/design"];

const chrome = await chromeLauncher.launch({ chromePath: chromium.executablePath(), chromeFlags: ["--headless=new", "--no-sandbox"] });
let failed = false;
try {
  for (const route of ROUTES) {
    const result = await lighthouse(`${BASE}${route}`, { port: chrome.port, onlyCategories: ["accessibility"], logLevel: "error" });
    const category = result.lhr.categories.accessibility;
    const score = Math.round(category.score * 100);
    const misses = category.auditRefs
      .map((ref) => result.lhr.audits[ref.id])
      .filter((a) => a.score !== null && a.score < 1)
      .map((a) => `${a.id}: ${a.title}`);
    console.log(`${score === 100 ? "ok  " : "FAIL"} ${route} ${score}${misses.length ? `\n       ${misses.join("\n       ")}` : ""}`);
    if (score < 100) failed = true;
  }
} finally {
  await chrome.kill();
}
process.exit(failed ? 1 : 0);
