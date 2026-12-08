// Contrast of every text and UI colour pair in DESIGN.md 3, read from globals.css so it
// cannot drift from the CSS. Run: npm run contrast (prints the report); tests/tokens.test.ts
// fails the build if any pair drops under its floor.
import { readFileSync } from "node:fs";

export type Mode = "light" | "dark" | "high contrast";
export type Row = { mode: Mode; fg: string; bg: string; use: string; min: number; ratio: number };

const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
const hc = css.slice(css.indexOf(':root[data-contrast="more"]'));

function token(name: string, mode: Mode): string {
  if (mode === "high contrast") {
    const m = hc.match(new RegExp(String.raw`--${name}:\s*(#\w{6})`));
    if (!m) throw new Error(`high-contrast token --${name} not found`);
    return m[1];
  }
  const m = css.match(new RegExp(String.raw`--${name}:\s*light-dark\((#\w{6}),\s*(#\w{6})\)`));
  if (!m) throw new Error(`token --${name} not found`);
  return mode === "light" ? m[1] : m[2];
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// [text or UI colour, background, what it is used for, floor]. DESIGN 3: text 4.5, step and
// lesson text 7 where possible, UI components 3.
const PAIRS: [string, string, string, number][] = [
  ["ink", "bg", "body text, headings", 7],
  ["ink", "card", "step text on the white sheet", 7],
  ...(["lavender", "peach", "mint", "blush", "sky"] as const).map(
    (p) => ["ink", p, `text on a ${p} task card`, 7] as [string, string, string, number],
  ),
  ["ink-muted", "bg", "secondary text", 4.5],
  ["ink-muted", "card", "secondary text on the sheet", 4.5],
  ["on-accent", "accent", "primary button label", 4.5],
  ["accent", "bg", "links, secondary button label", 4.5],
  ["accent", "card", "links on the sheet", 4.5],
  ["focus-outer", "bg", "focus ring outer (UI)", 3],
  ["focus-outer", "card", "focus ring outer on the sheet (UI)", 3],
  ["accent", "lavender", "selected-choice border (UI)", 3],
  ["accent", "sky", "quiet buttons on the waiting check-in", 4.5],
];

export function rows(): Row[] {
  return (["light", "dark", "high contrast"] as const).flatMap((mode) =>
    PAIRS.map(([fg, bg, use, min]) => ({ mode, fg, bg, use, min, ratio: contrast(token(fg, mode), token(bg, mode)) })),
  );
}

if (import.meta.main) {
  const all = rows();
  console.log("| Mode | Colour | On | Used for | Ratio | Floor | Result |\n|---|---|---|---|---|---|---|");
  for (const r of all)
    console.log(`| ${r.mode} | --${r.fg} | --${r.bg} | ${r.use} | ${r.ratio.toFixed(2)}:1 | ${r.min}:1 | ${r.ratio >= r.min ? "pass" : "FAIL"} |`);
  console.log(`\n${all.filter((r) => r.ratio >= r.min).length} of ${all.length} pairs pass.`);
}
