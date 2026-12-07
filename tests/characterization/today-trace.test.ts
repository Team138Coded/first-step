import { describe, expect, it } from "vitest";
import { act, openToday, view, type TodayAction, type TodayState, type TodayView } from "@/lib/engine/today";
import { tasks } from "./fixtures";

// "next" means: Done if a step is showing, otherwise Start (after a finished task).
type Entry = [day: string, action: "open" | "next" | TodayAction];
const day = (d: string, steps: number): Entry[] => [[d, "open"], ...Array<Entry>(steps).fill([d, "next"])];

const SCRIPT: Entry[] = [
  ["2026-01-05", "open"], ["2026-01-05", "done"], ["2026-01-05", "notNow"], ["2026-01-05", "notNow"],
  ["2026-01-05", "smaller"], ["2026-01-05", "done"], ["2026-01-05", "again"], ["2026-01-05", "done"],
  ...day("2026-01-06", 22), ...day("2026-01-07", 22), ...day("2026-01-08", 22), // every task, every step
  ...day("2026-01-12", 22), // after a 4-day gap
];

// Keep the snapshot readable: what is shown, not the whole task object behind it.
const brief = (v: TodayView) =>
  v.kind === "step" ? { kind: v.kind, task: v.task.id, text: v.text, first: v.first } : v;

function run() {
  let s: TodayState | undefined;
  return SCRIPT.map(([d, a]) => {
    const action = a === "next" ? (view(s!, tasks).kind === "step" ? "done" : "start") : a;
    s = action === "open" ? openToday(s, tasks, d) : act(s!, action, tasks, d);
    return { day: d, action, view: brief(view(s, tasks)), state: s };
  });
}

const endOf = (trace: ReturnType<typeof run>, d: string) => trace.filter((e) => e.day === d).at(-1)!.state.steady;

describe("Today reducer, golden trace", () => {
  const trace = run();

  it("matches the recorded trace", () => {
    expect(trace).toMatchSnapshot();
  });

  it("pins a rise after steady days and a drop after a gap", () => {
    // Today's engine rises within a day (steps done in a row) and drops one level when a
    // task is started after a gap, then can rise again; so look for the dip, not the day's end.
    const [first, risen] = ["2026-01-05", "2026-01-08"].map((d) => endOf(trace, d));
    const ids = Object.keys(risen);
    expect(ids.some((id) => risen[id].level > (first[id]?.level ?? 0))).toBe(true);
    const afterGap = trace.filter((e) => e.day === "2026-01-12");
    expect(afterGap.some((e) => ids.some((id) => (e.state.steady[id]?.level ?? 99) < risen[id].level))).toBe(true);
  });
});
