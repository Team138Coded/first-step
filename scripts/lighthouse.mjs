/*
 * Lighthouse accessibility audit on every route. Usage: start the app (npm run build
 * && npm run start), then `npm run lighthouse`. Uses Playwright's Chromium, or the installed
 * Chrome if that is missing. Exits non-zero if any route scores below 100 for accessibility.
 * CATEGORY=performance reports performance scores and timings instead, without failing.
 */
import { existsSync } from "node:fs";
import { chromium } from "@playwright/test";
import * as chromeLauncher from "chrome-launcher";
import lighthouse from "lighthouse";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const CATEGORY = process.env.CATEGORY ?? "accessibility";
const ROUTES = ["/onboarding", "/today", "/tasks", "/baseline", "/learn", "/path", "/settings", "/caregiver", "/demo", "/design"];

const chrome = await chromeLauncher.launch({ chromePath: existsSync(chromium.executablePath()) ? chromium.executablePath() : undefined, chromeFlags: ["--headless=new", "--no-sandbox"] });
let failed = false;
try {
  for (const route of ROUTES) {
    const result = await lighthouse(`${BASE}${route}`, { port: chrome.port, onlyCategories: [CATEGORY], logLevel: "error" });
    const category = result.lhr.categories[CATEGORY];
    if (CATEGORY === "performance") {
      const ms = (id) => Math.round(result.lhr.audits[id].numericValue);
      console.log(`${route} ${Math.round(category.score * 100)}  FCP ${ms("first-contentful-paint")} ms  LCP ${ms("largest-contentful-paint")} ms  TBT ${ms("total-blocking-time")} ms  CLS ${result.lhr.audits["cumulative-layout-shift"].numericValue.toFixed(3)}`);
      continue;
    }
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
