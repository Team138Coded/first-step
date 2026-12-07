import { describe, expect, it } from "vitest";
import {
  FRESH_BASELINE, baselineAct, baselineProfile, baselineView, type BaselineState,
} from "@/lib/engine/baseline";
import { suggest } from "@/lib/engine/suggest";
import { bank } from "./fixtures";

type Choice = number | "notSure";
const POLICIES: Record<string, (turn: number) => Choice> = {
  alwaysFirst: () => 0,
  alwaysNotSure: () => "notSure",
  alternating: (t) => (t % 2 === 0 ? 0 : "notSure"),
};

function run(policy: (turn: number) => Choice) {
  let s: BaselineState = baselineAct(FRESH_BASELINE, { type: "start" }, bank);
  for (let turn = 0; turn < 200; turn++) {
    const v = baselineView(s, bank);
    if (v.kind === "done") return s;
    s = v.kind === "item"
      ? baselineAct(s, { type: "answer", itemId: v.item.id, choice: policy(turn), by: "hand", heardAgain: false }, bank)
      : baselineAct(s, { type: "carryOn" }, bank);
  }
  throw new Error("baseline did not finish in 200 actions");
}

describe("baseline, golden trace", () => {
  for (const [name, policy] of Object.entries(POLICIES)) {
    it(name, () => {
      const { answers } = run(policy);
      const profile = baselineProfile(answers, bank);
      expect({ answers, profile, suggestions: suggest(profile.domains) }).toMatchSnapshot();
    });
  }
});
