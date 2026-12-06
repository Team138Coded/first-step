/*
 * The baseline shell: "Getting to know you", as one pure reducer. Questions come in
 * small groups with a rest between, a break is always one tap away, and the place is
 * saved after every answer.
 *
 * shortcut: questions come in a fixed order and nothing adapts yet; adaptive
 * difficulty and the per-domain profile are Phase 3.
 */

/** Questions per group before a rest. Placeholder until the real number is set (open question Q6). */
export const ITEMS_PER_GROUP = 3;

export type BaselineAnswer = { itemId: string; choice: number | "notSure" };

export type BaselineState = {
  version: 1;
  started: boolean;
  answers: BaselineAnswer[]; // in order; the next question is answers.length
  resting: boolean; // a rest between groups
  onBreak: boolean; // the person asked for a break, or came back later
};

export const FRESH_BASELINE: BaselineState = { version: 1, started: false, answers: [], resting: false, onBreak: false };

export type BaselineView =
  | { kind: "intro" }
  | { kind: "item"; index: number }
  | { kind: "rest" }
  | { kind: "break" }
  | { kind: "done" };

/** Exactly one thing to show. */
export function baselineView(s: BaselineState, itemCount: number): BaselineView {
  if (!s.started) return { kind: "intro" };
  if (s.answers.length >= itemCount) return { kind: "done" };
  if (s.onBreak) return { kind: "break" };
  if (s.resting) return { kind: "rest" };
  return { kind: "item", index: s.answers.length };
}

export type BaselineAction =
  | { type: "start" }
  | { type: "answer"; itemId: string; choice: number | "notSure" }
  | { type: "carryOn" } // from a rest or a break
  | { type: "takeBreak" };

export function baselineAct(s: BaselineState, action: BaselineAction, itemCount: number): BaselineState {
  switch (action.type) {
    case "start":
      return { ...s, started: true };
    case "answer": {
      if (baselineView(s, itemCount).kind !== "item") return s;
      const answers = [...s.answers, { itemId: action.itemId, choice: action.choice }];
      // A rest after each full group, but not after the last question.
      const resting = answers.length % ITEMS_PER_GROUP === 0 && answers.length < itemCount;
      return { ...s, answers, resting };
    }
    case "carryOn":
      return { ...s, onBreak: false, resting: false };
    case "takeBreak":
      return s.started ? { ...s, onBreak: true } : s;
  }
}

/** Coming back to an unfinished baseline starts on the break screen: "your place is saved". */
export function baselineReturn(s: BaselineState, itemCount: number): BaselineState {
  return baselineView(s, itemCount).kind === "item" ? { ...s, onBreak: true } : s;
}
