import { describe, expect, it } from "vitest";
import { tasks } from "@/data";
import { personalNodes } from "@/core/tasks";
import { MAX_STEPS, readTemplate, toTemplate } from "@/lib/engine/share";
import { act, openToday } from "@/lib/engine/today";

const DAY = "2026-12-09";
const breakfast = tasks.find((t) => t.id === "breakfast")!;
const ids = tasks.map((t) => t.id);

describe("task-library sharing", () => {
  it("round-trips every sample task, with a new id so nothing is replaced", () => {
    for (const task of tasks) {
      const r = readTemplate(JSON.stringify(toTemplate(task, [])), ids);
      expect(r.ok).toBe(true);
      if (!r.ok) continue;
      expect(r.task.id).toBe(`${task.id}-2`);
      expect(r.task.steps).toEqual(task.steps);
      expect(r.task.status).toBe("sample");
    }
  });

  it("builds in the person's smaller steps, authored and generic, and still reads back", () => {
    const authored = breakfast.steps.find((s) => s.finer?.length)!;
    const generic = breakfast.steps.find((s) => !s.finer?.length)!;
    const t = toTemplate(breakfast, [authored.id, generic.id]);
    expect(t.task.steps.map((s) => s.id)).toEqual(personalNodes(breakfast, [authored.id, generic.id]).map((n) => n.id));
    expect(t.task.steps.some((s) => s.id === authored.id)).toBe(false);
    const r = readTemplate(JSON.stringify(t), []);
    expect(r.ok && r.task.steps.length).toBe(t.task.steps.length);
  });

  it("carries nothing about the person: only the task and its small things", () => {
    // A person with real history: steps done, split, skipped.
    let s = openToday(undefined, [breakfast], DAY);
    s = act(act(act(s, "done", [breakfast], DAY), "smaller", [breakfast], DAY), "notNow", [breakfast], DAY);
    const text = JSON.stringify(toTemplate(breakfast, s.splits.breakfast ?? []));
    expect(Object.keys(JSON.parse(text))).toEqual(["kind", "version", "task"]);
    expect(Object.keys(JSON.parse(text).task).sort()).toEqual(["activity", "doneLine", "id", "name", "status", "steps"]);
    for (const key of ["mvt", "decay", "history", "practice", "outcomes", "lastStarted", "hours", DAY]) expect(text).not.toContain(key);
  });

  it("drops unknown fields from a pasted template", () => {
    const t = toTemplate(breakfast, []) as unknown as { task: Record<string, unknown> & { steps: Record<string, unknown>[] } };
    t.task.owner = "Sam";
    t.task.steps[0].note = "<script>";
    const r = readTemplate(JSON.stringify(t), []);
    expect(r.ok).toBe(true);
    expect(JSON.stringify(r)).not.toContain("Sam");
    expect(JSON.stringify(r)).not.toContain("script");
  });

  const broken = (change: (t: { task: { steps: Record<string, unknown>[] } & Record<string, unknown> }) => void) => {
    const t = structuredClone(toTemplate(breakfast, [])) as never;
    change(t);
    return readTemplate(JSON.stringify(t), []);
  };

  it("refuses what isn't a template, in plain words", () => {
    expect(readTemplate("hello", [])).toMatchObject({ ok: false });
    expect(readTemplate("{}", [])).toMatchObject({ ok: false });
    expect(readTemplate("x".repeat(60_000), [])).toMatchObject({ ok: false });
  });

  it("refuses a loop, a missing step, a step that comes too early, and bad ratings", () => {
    expect(broken((t) => (t.task.steps[0].needs = [t.task.steps[1].id]))).toMatchObject({ ok: false });
    expect(broken((t) => (t.task.steps[1].needs = ["nowhere"]))).toMatchObject({ ok: false });
    expect(broken((t) => (t.task.steps[0].needs = [t.task.steps[0].id]))).toMatchObject({ ok: false });
    expect(broken((t) => ((t.task.steps[0].ease as Record<string, unknown>).vague = 9))).toMatchObject({ ok: false });
    expect(broken((t) => (t.task.steps[1].id = t.task.steps[0].id))).toMatchObject({ ok: false });
  });

  it("refuses too many steps and medicine steps", () => {
    expect(broken((t) => (t.task.steps = Array.from({ length: MAX_STEPS + 1 }, (_, i) => ({ ...t.task.steps[0], id: `s${i}`, needs: [] }))))).toMatchObject({ ok: false });
    const r = broken((t) => (t.task.steps[0].label = "Take your tablets"));
    expect(r).toEqual({ ok: false, message: "This task mentions medicine. First Step can't include medicine steps yet." });
  });
});
