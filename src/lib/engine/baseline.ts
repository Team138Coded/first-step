import type { Item } from "./types";

/*
 * "Getting to know you", as pure functions. It places a learner in the curriculum. It
 * does not diagnose or measure anything about the person, and nothing here is shown as
 * a score.
 *
 * - One domain at a time. Each starts at the middle difficulty. An answer that fits
 *   moves one step harder; one that doesn't, or "not sure", moves one step easier.
 * - A domain ends after a few questions, after the answers have changed direction
 *   twice, or when the easiest or hardest question has been reached.
 * - Questions come in small groups with a rest between, a break is always one tap
 *   away, and the place is saved after every answer.
 * - The result is a level per domain, in words, each with one plain reason.
 *
 * Every threshold is a named constant. They are placeholders until the real numbers
 * are chosen (open question Q6).
 */

/** Questions per group before a rest. */
export const ITEMS_PER_GROUP = 3;
/** Where every domain starts, on the 1–5 difficulty scale. */
export const START_DIFFICULTY = 3;
/** The most questions any one domain asks. */
export const MOST_PER_DOMAIN = 4;
/** A domain ends once the answers have changed direction this many times. */
export const TURNS_TO_STOP = 2;
/** An interaction observation needs at least this many answers, and this share of them. */
export const OBSERVE_MIN_ANSWERS = 3;
export const OBSERVE_SHARE = 0.5;

const EASIEST = 1;
const HARDEST = 5;

/** How the answer was given: by speaking, or by hand (touch, mouse, keyboard, switch). */
export type AnsweredBy = "voice" | "hand";

export type BaselineAnswer = {
  itemId: string;
  choice: number | "notSure";
  by: AnsweredBy;
  heardAgain: boolean; // the person asked to hear this question again
};

export type BaselineState = {
  version: 2;
  started: boolean;
  answers: BaselineAnswer[]; // in order
  resting: boolean; // a rest between groups
  onBreak: boolean; // the person asked for a break, or came back later
};

export const FRESH_BASELINE: BaselineState = { version: 2, started: false, answers: [], resting: false, onBreak: false };

/** The item bank and the order its domains are asked in. */
export type Bank = { domains: readonly string[]; items: readonly Item[] };

type Step = { difficulty: number; fits: boolean };

/** One domain's answers so far, as difficulty and whether the answer fitted. Unknown items are ignored. */
function trail(answers: readonly BaselineAnswer[], bank: Bank, domain: string): Step[] {
  const byId = new Map(bank.items.map((i) => [i.id, i]));
  return answers.flatMap((a) => {
    const item = byId.get(a.itemId);
    if (!item || item.domain !== domain) return [];
    return [{ difficulty: item.difficulty, fits: a.choice !== "notSure" && item.fits.includes(a.choice) }];
  });
}

/** How many times the answers changed direction (fitting, then not, or the other way). */
function turns(t: readonly Step[]): number {
  return t.filter((s, i) => i > 0 && s.fits !== t[i - 1].fits).length;
}

function domainFinished(t: readonly Step[]): boolean {
  const last = t.at(-1);
  if (!last) return false;
  const atEdge = (last.fits && last.difficulty >= HARDEST) || (!last.fits && last.difficulty <= EASIEST);
  return atEdge || t.length >= MOST_PER_DOMAIN || turns(t) >= TURNS_TO_STOP;
}

function targetDifficulty(t: readonly Step[]): number {
  const last = t.at(-1);
  if (!last) return START_DIFFICULTY;
  return Math.min(HARDEST, Math.max(EASIEST, last.difficulty + (last.fits ? 1 : -1)));
}

/**
 * The next question, or undefined when every domain is finished. In the current
 * domain it is the unseen question closest to the target difficulty; on a tie, the
 * gentler one. A domain with no unseen questions left is finished too.
 */
export function nextItem(answers: readonly BaselineAnswer[], bank: Bank): Item | undefined {
  const seen = new Set(answers.map((a) => a.itemId));
  for (const domain of bank.domains) {
    const t = trail(answers, bank, domain);
    if (domainFinished(t)) continue;
    const want = targetDifficulty(t);
    const left = bank.items.filter((i) => i.domain === domain && !seen.has(i.id));
    if (left.length === 0) continue;
    return left.reduce((best, i) => {
      const gap = Math.abs(i.difficulty - want);
      const bestGap = Math.abs(best.difficulty - want);
      return gap < bestGap || (gap === bestGap && i.difficulty < best.difficulty) ? i : best;
    });
  }
  return undefined;
}

export type BaselineView =
  | { kind: "intro" }
  | { kind: "item"; item: Item }
  | { kind: "rest" }
  | { kind: "break" }
  | { kind: "done" };

/** Exactly one thing to show. */
export function baselineView(s: BaselineState, bank: Bank): BaselineView {
  if (!s.started) return { kind: "intro" };
  const item = nextItem(s.answers, bank);
  if (!item) return { kind: "done" };
  if (s.onBreak) return { kind: "break" };
  if (s.resting) return { kind: "rest" };
  return { kind: "item", item };
}

export type BaselineAction =
  | { type: "start" }
  | { type: "answer"; itemId: string; choice: number | "notSure"; by: AnsweredBy; heardAgain: boolean }
  | { type: "carryOn" } // from a rest or a break
  | { type: "takeBreak" };

export function baselineAct(s: BaselineState, action: BaselineAction, bank: Bank): BaselineState {
  switch (action.type) {
    case "start":
      return { ...s, started: true };
    case "answer": {
      const view = baselineView(s, bank);
      // Only the question on screen can be answered; a late or doubled answer changes nothing.
      if (view.kind !== "item" || view.item.id !== action.itemId) return s;
      const { itemId, choice, by, heardAgain } = action;
      const answers = [...s.answers, { itemId, choice, by, heardAgain }];
      // A rest after each full group, but not after the last question.
      const resting = answers.length % ITEMS_PER_GROUP === 0 && nextItem(answers, bank) !== undefined;
      return { ...s, answers, resting };
    }
    case "carryOn":
      return { ...s, onBreak: false, resting: false };
    case "takeBreak":
      return s.started ? { ...s, onBreak: true } : s;
  }
}

/** Coming back to an unfinished baseline starts on the break screen: "your place is saved". */
export function baselineReturn(s: BaselineState, bank: Bank): BaselineState {
  return baselineView(s, bank).kind === "item" ? { ...s, onBreak: true } : s;
}

/* ---------- The profile ---------- */

export type DomainLevel = "starting" | "building" | "confident" | "ready";

/** The four levels, in words. Never shown as numbers. */
export const LEVEL_NAMES: Record<DomainLevel, string> = {
  starting: "Starting out",
  building: "Building",
  confident: "Confident",
  ready: "Ready to move on",
};

/** One plain sentence per level, for the recommendation to say why. */
export const LEVEL_REASONS: Record<DomainLevel, string> = {
  starting: "We'll begin with the first steps and build from there.",
  building: "Some of this is already familiar, so we'll build on that.",
  confident: "You're comfortable with much of this, so we'll start a little further in.",
  ready: "You're already comfortable with this, so we'll start a step further on.",
};

export type DomainProfile = { domain: string; level: DomainLevel; reason: string };

export type BaselineProfile = { domains: DomainProfile[]; observations: string[] };

/** The level is set by the hardest question whose answer fitted. No fitting answer is "starting out". */
function levelFor(t: readonly Step[]): DomainLevel {
  const hardest = Math.max(0, ...t.filter((s) => s.fits).map((s) => s.difficulty));
  if (hardest >= 5) return "ready";
  if (hardest === 4) return "confident";
  if (hardest === 3) return "building";
  return "starting";
}

/**
 * A level per domain that has answers, in the bank's order, and interaction
 * observations. Observations describe how the person liked to answer, never the person.
 */
export function baselineProfile(answers: readonly BaselineAnswer[], bank: Bank): BaselineProfile {
  const domains = bank.domains.flatMap((domain) => {
    const t = trail(answers, bank, domain);
    if (t.length === 0) return [];
    const level = levelFor(t);
    return [{ domain, level, reason: LEVEL_REASONS[level] }];
  });

  const observations: string[] = [];
  const often = (n: number) => answers.length >= OBSERVE_MIN_ANSWERS && n / answers.length >= OBSERVE_SHARE;
  if (often(answers.filter((a) => a.by === "voice").length)) observations.push("Liked to answer by speaking.");
  if (often(answers.filter((a) => a.heardAgain).length)) observations.push("Often liked to hear a question again.");
  return { domains, observations };
}
