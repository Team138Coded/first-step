// CLI demo of src/core: prints each decision the algorithms make, with its explanation.
// Run: node scripts/core-demo.ts   (Node 22.18+ runs TypeScript directly)
// All task and concept data here is SAMPLE content, not reviewed by a specialist.
import tasksJson from "../src/data/tasks.json" with { type: "json" };
import {
  CONFIG, FRESH_DECAY, FRESH_MVT, Frontier, Scheduler, conceptGraph, decisionLine, diagnosticDone, features,
  freshKnowledge, friction, fringe, infer, learningPath, mvtOpen, mvtSuccess, nextConcept, onFailedStart,
  pHat, personalNodes, schedule, shouldSplit, whyThisStep, type Concept, type TaskType,
} from "../src/core/index.ts";

const tasks = tasksJson as unknown as TaskType[];
const demo = tasks.filter((t) => t.id === "breakfast" || t.id === "tidy");
const title = (s: string) => console.log(`\n== ${s} ==`);

title("1. Scheduler: one person works through breakfast and tidying (R = H = 0.5, no skips)");
{
  const state = demo.map((t) => ({ task: t, nodes: personalNodes(t, []), frontier: new Frontier(personalNodes(t, [])) }));
  for (let turn = 1; ; turn++) {
    const heap = new Scheduler();
    const info = new Map<string, { label: string; F: number; P: number; dominant: ReturnType<typeof friction>["dominant"]; at: (typeof state)[number] }>();
    state.forEach((s, order) => {
      for (const id of s.frontier.available()) {
        const node = s.nodes.find((n) => n.id === id)!;
        const { F, dominant } = friction(features(node.ease, 0));
        const P = pHat(F, 0.5, 0.5, 0);
        info.set(`${s.task.id}/${id}`, { label: node.label, F, P, dominant, at: s });
        heap.update({ key: `${s.task.id}/${id}`, P, F, taskOrder: order });
      }
    });
    const top = heap.peek();
    if (!top) break;
    const pick = info.get(top.key)!;
    const easiest = [...info.values()].every((x) => x.F >= pick.F);
    console.log(`${String(turn).padStart(2)}. ${decisionLine(pick.label, pick.F, pick.P, pick.dominant)}`);
    console.log(`    says: "${whyThisStep(easiest, pick.dominant)}"`);
    pick.at.frontier.complete(top.key.split("/")[1]);
  }
}

title("2. Decayed re-decomposition: 'not now' on 'Open the fridge'");
{
  const H = 3_600_000;
  for (const [label, gap] of [["two in one morning", 2 * H], ["two a week apart", 7 * 24 * H]] as const) {
    const D = onFailedStart(onFailedStart(FRESH_DECAY, 0), gap);
    console.log(`${label}: D = ${D.D.toFixed(2)} -> ${shouldSplit(D) ? "split into smaller steps" : "stays as it is"}`);
  }
  const split = personalNodes(tasks.find((t) => t.id === "breakfast")!, ["open-fridge"]);
  console.log("after the split:", split.filter((n) => n.parent === "open-fridge").map((n) => `"${n.label}"`).join(" -> "));
}

title("3. MVT ladder for breakfast");
{
  const m = tasks.find((t) => t.id === "breakfast")!.steps.length;
  let s = FRESH_MVT;
  for (const day of ["2026-01-05", "2026-01-05", "2026-01-06", "2026-01-07"]) {
    s = mvtSuccess(s, day, m);
    console.log(`${day}: finished the entry step -> level ${s.level}, streak ${s.sigma} (one success a day counts)`);
  }
  s = mvtOpen(s, "2026-01-12", m);
  console.log(`2026-01-12, after a quiet spell: level ${s.level} (one step back, never locked out)`);
}

title("4. CSP check-ins for one week");
{
  const H = 60;
  const word = (t: number) => `day ${Math.floor(t / 1440) + 1} ${String(Math.floor((t % 1440) / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
  const week = {
    checkIns: [
      { id: "morning hello", notifies: ["user", "caregiver"] as const },
      { id: "breakfast follow-up", notBefore: 8 * H, after: "morning hello", notifies: ["caregiver"] as const },
      { id: "tidy follow-up", day: 2, notifies: ["user"] as const },
    ],
    caregiverFree: [{ start: 7 * H, end: 9 * H }, { start: 17 * H, end: 19 * H }],
    userBusy: [{ start: 7 * H, end: 7 * H + 30 }],
  };
  const r = schedule(week);
  if (r.ok) for (const [id, t] of Object.entries(r.times)) console.log(`${id}: ${word(t)}`);
  const tight = schedule({ ...week, checkIns: week.checkIns.map((c) => ({ ...c, day: 0 })), caregiverFree: [{ start: 17 * H, end: 18 * H }] });
  console.log("all on one day with one free hour:", tight.ok ? "fits" : `no schedule; blocked by ${tight.blocking}`);
  console.log(`limits: ${CONFIG.csp.maxPerDay.user}/day for the person, ${CONFIG.csp.maxPerDay.caregiver}/day for the caregiver, ${CONFIG.csp.minGapMinutes} min apart`);
}

title("5. Learning diagnostic on a sample concept graph (no marks shown to the learner)");
{
  const concepts: Concept[] = [
    { id: "count-to-10", needs: [], difficulty: 1 },
    { id: "add-small", needs: ["count-to-10"], difficulty: 1 },
    { id: "take-away-small", needs: ["count-to-10"], difficulty: 2 },
    { id: "add-tens", needs: ["add-small"], difficulty: 2 },
    { id: "add-carry", needs: ["add-tens"], difficulty: 3 },
  ];
  const knows = new Set(["count-to-10", "add-small"]); // the simulated learner
  const g = conceptGraph(concepts);
  let k = freshKnowledge(g);
  let asked = 0;
  while (!diagnosticDone(k, asked)) {
    const id = nextConcept(g, k)!;
    const answers = [knows.has(id), knows.has(id)];
    asked += answers.length;
    const out = infer(g, k, id, answers);
    if (out === "ask") throw new Error("two agreeing answers never ask again");
    console.log(`asked about ${id} (two items): ${answers[0] ? "both fit" : "both missed"} -> ${Object.entries(out).filter(([c, v]) => v !== k[c]).map(([c, v]) => `${c}=${v}`).join(", ")}`);
    k = out;
  }
  console.log(`items used: ${asked} of ${CONFIG.learning.budget}`);
  console.log("fringe (teach next):", fringe(g, k).join(", "));
  console.log("path (easiest ready first):", learningPath(g, k).join(" -> "));
}
