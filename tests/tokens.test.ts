import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Reads the real tokens from globals.css so this check can't drift from the CSS.
const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");

function token(name: string, mode: "light" | "dark"): string {
  const match = css.match(new RegExp(`--${name}:\\s*(?:light-dark\\((#\\w{6}),\\s*(#\\w{6})\\)|(#\\w{6}))`));
  if (!match) throw new Error(`token --${name} not found`);
  return match[3] ?? (mode === "light" ? match[1] : match[2]);
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// [text, background, minimum ratio]. 4.5 is the hard floor; 7 where we reach AAA.
const pairs: [string, string, number][] = [
  ["ink", "board", 7], // body text straight on kraft
  ["ink", "sheet", 7],
  ["on-paper", "paper", 7], // the current step's words
  ["ink-soft", "sheet", 7],
  ["ink-soft", "board", 4.5], // secondary text on kraft: AA
  ["on-fold", "fold", 7], // the crank's label
  ["on-fold", "fold-deep", 7], // crank hover, chosen option
  ["fold-deep", "sheet", 7], // links on paper
  ["fold-deep", "board", 4.5], // links on kraft (bold)
  ["fold", "board", 3], // focus ring and outlines (non-text)
  ["fold", "sheet", 3],
];

describe.each(["light", "dark"] as const)("%s tokens", (mode) => {
  it.each(pairs)("%s on %s reaches %s:1", (fg, bg, min) => {
    expect(contrast(token(fg, mode), token(bg, mode))).toBeGreaterThanOrEqual(min);
  });
});
