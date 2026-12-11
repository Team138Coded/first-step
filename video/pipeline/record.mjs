// Drives the real running app through the demo flow while recording, firing each action at
// the measured start of its sentence (build/timeline.json). For each action it reads the state
// the app saved to local storage and writes what changed to public/demo-log.json.
// Run with the app built and served: node pipeline/record.mjs http://localhost:3001
import { chromium } from "@playwright/test";
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1");
const base = process.argv[2] ?? "http://localhost:3001";
const timeline = JSON.parse(readFileSync(join(root, "build", "timeline.json"), "utf8"));
const seg = timeline.segments.find((s) => s.id === "demo");
const fake = readFileSync(join(root, "pipeline", "fake-voice.js"), "utf8");
const tasks = JSON.parse(readFileSync(join(root, "..", "src", "data", "tasks.json"), "utf8"));
const labels = new Map();
const taskNames = new Map();
for (const t of tasks.tasks ?? tasks) {
  taskNames.set(t.id, t.name);
  for (const s of t.steps) {
    labels.set(s.id, s.label);
    for (const f of s.finer ?? []) labels.set(f.id, f.label);
  }
}
const nameOf = (id) => labels.get(id) ?? id;

const videoDir = join(root, "build", "rec");
rmSync(videoDir, { recursive: true, force: true });
mkdirSync(videoDir, { recursive: true });
mkdirSync(join(root, "public"), { recursive: true });

// The lesson route, the one real server round trip (no API key here, so the hand-written lesson).
const apiUrl = `${base}/api/lesson?topic=animal-names&level=1&format=story`;
const apiStart = Date.now();
const apiRes = await fetch(apiUrl);
const apiJson = await apiRes.json();
writeFileSync(join(root, "public", "api.json"), JSON.stringify({ url: apiUrl.replace(base, ""), status: apiRes.status, ms: Date.now() - apiStart, source: apiJson.source, level: apiJson.level, format: apiJson.format, firstIdea: apiJson.lesson?.ideas?.[0]?.text }, null, 1));

const browser = await chromium.launch({ channel: "chrome" });
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, recordVideo: { dir: videoDir, size: { width: 1280, height: 800 } } });
const page = await context.newPage();
const videoStart = Date.now();
await page.clock.setFixedTime(new Date("2026-12-14T09:00:00"));
await page.addInitScript(() => localStorage.setItem("first-step-settings", JSON.stringify({ onboarded: true, story: "off" })));
await page.addInitScript(fake);
await page.goto(base + "/today");
await page.getByRole("button", { name: "Done", exact: true }).waitFor();
await page.waitForTimeout(1500); // fonts and the scene settle before the clock starts

const stateNow = () => page.evaluate(() => ({ today: localStorage.getItem("first-step-today"), said: [...window.__said] }));
const step = () => page.locator("main .text-step").first().innerText();
const say = (phrase) => page.evaluate((p) => window.__heard.push(p), phrase);
const click = (name) => page.getByRole("button", { name, exact: true }).click();

const ACTIONS = {
  open: { title: "GET /today", note: "page served; state read from local storage", run: async () => {} },
  why: { title: "Why this step?", note: "no state change: the reason saved with the step", run: () => click("Why this step?") },
  talk: { title: "Talk: microphone on", note: "useVoiceLoop starts listening", run: () => click("Talk") },
  notNow: { title: 'heard "not now" → act(state, "notNow")', run: () => say("not now") },
  smaller: { title: 'heard "make it smaller" → act(state, "smaller")', run: () => say("make it smaller") },
  didIt: { title: 'heard "I did it" → act(state, "done")', run: () => say("I did it") },
  done1: { title: 'tap Done → act(state, "done")', run: () => click("Done") },
  done2: { title: 'tap Done → act(state, "done")', run: () => click("Done") },
  done3: { title: 'tap Done → act(state, "done")', run: () => click("Done") },
};

function changes(before, after) {
  const a = after.today ? JSON.parse(after.today) : {};
  const b = before.today ? JSON.parse(before.today) : {};
  const lines = [];
  for (const [k, v] of Object.entries(a.skips ?? {})) if (b.skips?.[k]?.v !== v.v) lines.push(`K skips ${nameOf(k.split("/")[1])}: ${b.skips?.[k]?.v ?? 0} → ${+v.v.toFixed(2)}`);
  for (const [k, v] of Object.entries(a.decay ?? {})) if (+(b.decay?.[k]?.D ?? 0).toFixed(2) !== +v.D.toFixed(2)) lines.push(`D failure ${nameOf(k.split("/")[1])}: ${+(b.decay?.[k]?.D ?? 0).toFixed(2)} → ${+v.D.toFixed(2)}`);
  for (const [t, list] of Object.entries(a.splits ?? {})) for (const id of list) if (!b.splits?.[t]?.includes(id)) lines.push(`split ${nameOf(id)} → finer steps`);
  for (const [t, m] of Object.entries(a.mvt ?? {})) if (JSON.stringify(b.mvt?.[t]) !== JSON.stringify(m) && m.sigma > 0) lines.push(`MVT ${taskNames.get(t)}: level ${m.level}, streak ${m.sigma}`);
  for (const [t, o] of Object.entries(a.outcomes ?? {})) if ((b.outcomes?.[t]?.length ?? 0) !== o.length) lines.push(`R ${taskNames.get(t)}: ${o.at(-1) ? "start" : "skip"} noted`);
  if (a.current && JSON.stringify(a.current) !== JSON.stringify(b.current)) lines.push(`next: ${nameOf(a.current.stepId)} (${taskNames.get(a.current.taskId)})`);
  if (after.today !== before.today && after.today) lines.push(`saved first-step-today, ${after.today.length} bytes`);
  for (const line of after.said.slice(before.said.length)) lines.push(`said aloud: "${line}"`);
  return lines;
}

const t0 = Date.now();
await page.screenshot({ path: join(root, "public", "today.png") });
const log = [];
let before = await stateNow();
for (const s of seg.sentences) {
  if (!s.action) continue;
  const at = (s.start - seg.start) * 1000;
  const wait = t0 + at - Date.now();
  if (wait > 0) await page.waitForTimeout(wait);
  const fired = (Date.now() - t0) / 1000;
  await ACTIONS[s.action].run();
  await page.waitForTimeout(900);
  const after = await stateNow();
  const lines = ACTIONS[s.action].note ? [ACTIONS[s.action].note, ...changes(before, after)] : changes(before, after);
  log.push({ action: s.action, at: +fired.toFixed(2), title: ACTIONS[s.action].title, step: (await step()).trim(), lines });
  console.log(`${fired.toFixed(2).padStart(6)} s  ${ACTIONS[s.action].title}  →  ${(await step()).trim()}`);
  before = after;
}
const end = t0 + (seg.end - seg.start) * 1000 + 1000;
if (end > Date.now()) await page.waitForTimeout(end - Date.now());
await context.close();
await browser.close();

// The video file starts when the page was created; the demo starts t0 - videoStart later.
const webm = readdirSync(videoDir).find((f) => f.endsWith(".webm"));
execFileSync("ffmpeg", ["-y", "-v", "error", "-i", join(videoDir, webm), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-r", "30", "-crf", "18", join(root, "public", "demo.mp4")]);
writeFileSync(join(root, "public", "demo-log.json"), JSON.stringify({ offset: (t0 - videoStart) / 1000, log }, null, 1));
console.log(`video offset ${((t0 - videoStart) / 1000).toFixed(2)} s; ${log.length} actions logged; api ${apiRes.status} source=${apiJson.source}`);
