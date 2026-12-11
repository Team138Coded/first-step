// Real numbers for the algorithm scenes, computed by src/core on the sample data.
// Run: node video/pipeline/data.ts   (writes video/public/data.json)
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import tasksJson from "../../src/data/tasks.json" with { type: "json" };
import {
  FRESH_DECAY, FRESH_MVT, Frontier, features, friction, pHat, personalNodes, onFailedStart, shouldSplit,
  mvtSuccess, mvtOpen, ladderOf, schedule, conceptGraph, freshKnowledge, nextConcept, infer, diagnosticDone, fringe,
  type TaskType, type Concept,
} from "../../src/core/index.ts";

const tasks = tasksJson as unknown as TaskType[];
const demo = tasks.filter((t) => t.id === "breakfast" || t.id === "tidy");
const breakfast = tasks.find((t) => t.id === "breakfast")!;

// 1. The breakfast DAG and its first frontier.
const nodes = personalNodes(breakfast, []);
const dag = { nodes: nodes.map((n) => ({ id: n.id, label: n.label, needs: n.needs })), ready: new Frontier(nodes).available() };

// 2. Friction of "Walk to the kitchen", feature by feature.
const walk = nodes.find((n) => n.id === "walk-to-kitchen")!;
const f = features(walk.ease, 0);
const fr = friction(f);

// 3. The first scheduler choice: every ready step of breakfast and tidy, R = H = 0.5, K = 0.
const candidates = demo.flatMap((t, order) => {
  const ns = personalNodes(t, []);
  return new Frontier(ns).available().map((id) => {
    const n = ns.find((x) => x.id === id)!;
    const { F } = friction(features(n.ease, 0));
    return { task: t.name, label: n.label, F: +F.toFixed(2), P: +pHat(F, 0.5, 0.5, 0).toFixed(2), order };
  });
}).sort((a, b) => b.P - a.P || a.F - b.F || a.order - b.order);

// 4. Decay: two failed starts, two hours apart and a week apart.
const H = 3_600_000;
const decay = ([["One morning", 2 * H], ["A week apart", 7 * 24 * H]] as const).map(([label, gap]) => {
  const first = onFailedStart(FRESH_DECAY, 0);
  const second = onFailedStart(first, gap);
  return { label, D1: +first.D.toFixed(2), D2: +second.D.toFixed(2), split: shouldSplit(second) };
});

// 5. MVT ladder for breakfast.
const ladder = ladderOf(breakfast).map((id) => nodes.find((n) => n.id === id)?.label ?? id);
let s = FRESH_MVT;
const mvt = [] as { day: string; level: number; sigma: number; note: string }[];
for (const day of ["Mon", "Mon", "Tue", "Wed"]) {
  const iso = { Mon: "2026-01-05", Tue: "2026-01-06", Wed: "2026-01-07" }[day]!;
  s = mvtSuccess(s, iso, ladder.length);
  mvt.push({ day, level: s.level, sigma: s.sigma, note: "entry step done" });
}
s = mvtOpen(s, "2026-01-12", ladder.length);
mvt.push({ day: "Next Mon", level: s.level, sigma: s.sigma, note: "after a quiet spell" });

// 6. CSP check-ins for one week: the CLI demo's problem, solved by schedule().
const HM = 60;
const week = {
  checkIns: [
    { id: "morning hello", notifies: ["user", "caregiver"] as const },
    { id: "breakfast follow-up", notBefore: 8 * HM, after: "morning hello", notifies: ["caregiver"] as const },
    { id: "tidy follow-up", day: 2, notifies: ["user"] as const },
  ],
  caregiverFree: [{ start: 7 * HM, end: 9 * HM }, { start: 17 * HM, end: 19 * HM }],
  userBusy: [{ start: 7 * HM, end: 7 * HM + 30 }],
};
const solved = schedule(week);
const tight = schedule({ ...week, checkIns: week.checkIns.map((c) => ({ ...c, day: 0 })), caregiverFree: [{ start: 17 * HM, end: 18 * HM }] });
const csp = {
  caregiverFree: week.caregiverFree,
  userBusy: week.userBusy,
  times: solved.ok ? Object.entries(solved.times).map(([id, t]) => ({ id, day: Math.floor(t / 1440) + 1, minute: t % 1440 })) : [],
  tight: tight.ok ? "fits" : `blocked by ${tight.blocking}`,
};

// 7. Learning diagnostic on the CLI demo's sample graph.
const concepts: Concept[] = [
  { id: "count-to-10", needs: [], difficulty: 1 },
  { id: "add-small", needs: ["count-to-10"], difficulty: 1 },
  { id: "take-away-small", needs: ["count-to-10"], difficulty: 2 },
  { id: "add-tens", needs: ["add-small"], difficulty: 2 },
  { id: "add-carry", needs: ["add-tens"], difficulty: 3 },
];
const knows = new Set(["count-to-10", "add-small"]);
const g = conceptGraph(concepts);
let k = freshKnowledge(g);
let asked = 0;
const steps = [] as { asked: string; fit: boolean; state: Record<string, string> }[];
while (!diagnosticDone(k, asked)) {
  const id = nextConcept(g, k)!;
  const answers = [knows.has(id), knows.has(id)];
  asked += 2;
  k = infer(g, k, id, answers) as typeof k;
  steps.push({ asked: id, fit: answers[0], state: { ...k } });
}
const learning = { concepts, steps, asked, budget: 12, fringe: fringe(g, k) };

// Short real code excerpts, with file and line, for the scenes.
function excerpt(file: string, find: string, lines: number) {
  const src = readFileSync(new URL(`../../${file}`, import.meta.url), "utf8").split("\n");
  const at = src.findIndex((l) => l.includes(find));
  if (at < 0) throw new Error(`excerpt not found: ${file}: ${find}`);
  return { file, line: at + 1, code: src.slice(at, at + lines).join("\n") };
}
const code = {
  act: excerpt("src/lib/engine/today.ts", "export function act(", 8),
  choose: excerpt("src/lib/engine/today.ts", "for (const id of new Frontier(nodes, doneNodes).available())", 7),
  lesson: excerpt("src/app/api/lesson/route.ts", "if (process.env.ANTHROPIC_API_KEY)", 9),
  dag: excerpt("src/core/dag.ts", "export function validate", 1),
  friction: excerpt("src/core/friction.ts", "export function friction(", 1),
  pHat: excerpt("src/core/scheduler.ts", "export function pHat(", 3),
  decay: excerpt("src/core/decay.ts", "export function onFailedStart(", 3),
  mvt: excerpt("src/core/mvt.ts", "export function mvtSuccess(", 1),
  csp: excerpt("src/core/csp.ts", "// MRV: the unassigned check-in with the fewest values left.", 1),
  learning: excerpt("src/core/learning.ts", "export function nextConcept(", 1),
};

mkdirSync(new URL("../public/", import.meta.url), { recursive: true });
writeFileSync(new URL("../public/data.json", import.meta.url), JSON.stringify({ dag, walk: { features: f, F: fr.F, dominant: fr.dominant }, candidates, decay, ladder, mvt, csp, learning, code }, null, 1));
console.log("candidates:", candidates.slice(0, 4));
console.log("csp:", JSON.stringify(csp));
console.log("decay:", decay, "mvt:", mvt, "fringe:", learning.fringe, "F walk:", fr);
