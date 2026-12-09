import { validate } from "@/core/dag.ts";
import { personalNodes } from "@/core/tasks.ts";
import type { Ease, Step, SubStep, Task } from "./types";

/*
 * Task-library sharing (PRODUCT.md, ALGORITHMS.md Part A): save one person's version of a task
 * as a template that someone else can add and adapt. The template holds only the small things
 * and their order. Nothing about the person goes in: no name, no progress, no history, no
 * entry level, no timings. Reading a template is a trust boundary, so every field is checked
 * and rebuilt, and anything unknown is dropped.
 */

export const TEMPLATE_KIND = "first-step-template";
export const TEMPLATE_VERSION = 1;
export type Template = { kind: typeof TEMPLATE_KIND; version: typeof TEMPLATE_VERSION; task: Task };

/** Limits for a template from someone else: enough for a real routine, small enough to read. */
export const MAX_TEXT = 50_000;
export const MAX_STEPS = 40;
export const MAX_FINER = 10;
export const MAX_WORDS = 160;

/** The prototype has no medical or medication steps (CLAUDE.md), so a template with them is refused. */
const MEDICAL = /\b(medic\w*|pills?|tablets?|dose\w*|insulin|inhaler|injection|prescri\w*)\b/i;

/**
 * A person's version of a task as a template: the shared template with their smaller steps
 * built in, so the next person starts from the version that worked. O(V + E).
 */
export function toTemplate(task: Task, splitIds: readonly string[]): Template {
  const byId = new Map(task.steps.map((s) => [s.id, s]));
  const steps: Step[] = personalNodes(task, splitIds).map((n) => {
    const own = n.parent ? undefined : byId.get(n.id);
    const step: Step = { id: n.id, label: n.label, alt: n.alt, ease: { ...n.ease }, needs: [...n.needs] };
    // An authored step keeps its own smaller steps, so the next person can still split it.
    if (own?.finer?.length) step.finer = own.finer.map((f) => ({ id: f.id, label: f.label, alt: f.alt, ease: { ...f.ease } }));
    return step;
  });
  return {
    kind: TEMPLATE_KIND,
    version: TEMPLATE_VERSION,
    task: { id: task.id, name: task.name, activity: task.activity, doneLine: task.doneLine, status: "sample", steps },
  };
}

export type ReadResult = { ok: true; task: Task } | { ok: false; message: string };

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
// A generic split names its parts "step~0", "step~1": keep that form readable.
const ID = /^[a-z0-9][a-z0-9~-]{0,59}$/;

/** Thrown inside readTemplate with a message in plain words; caught and returned. */
class Refused extends Error {}
const refuse = (message: string): never => {
  throw new Refused(message);
};

function words(v: unknown, what: string): string {
  if (typeof v !== "string" || !v.trim() || v.length > MAX_WORDS) refuse(`${what} is missing or too long.`);
  const text = (v as string).trim();
  if (MEDICAL.test(text)) refuse("This task mentions medicine. First Step can't include medicine steps yet.");
  return text;
}

function ease(v: unknown): Ease {
  if (!isRecord(v)) return refuse("A small thing is missing its ratings.");
  const one = (k: keyof Ease) => {
    const n = v[k];
    return typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 5 ? n : refuse("A rating must be a whole number from 0 to 5.");
  };
  return { vague: one("vague"), physical: one("physical"), novel: one("novel"), sensory: one("sensory") };
}

function subStep(v: unknown, ids: Set<string>): SubStep {
  if (!isRecord(v)) return refuse("A small thing could not be read.");
  if (typeof v.id !== "string" || !ID.test(v.id) || ids.has(v.id)) refuse("Two small things share a name, or one has no name.");
  ids.add(v.id as string);
  return { id: v.id as string, label: words(v.label, "A small thing"), alt: words(v.alt, "A simpler wording"), ease: ease(v.ease) };
}

/**
 * Read a template someone shared. Checks the shape, the limits, that every step it needs is
 * in the task and comes first, and that the order has no loop (Kahn's algorithm, O(V + E)).
 * The task gets an id not already in `taken`, so it never replaces an existing task.
 */
export function readTemplate(text: string, taken: readonly string[]): ReadResult {
  if (text.length > MAX_TEXT) return { ok: false, message: "That is too long to be a shared task." };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, message: "That doesn't look like a shared task. Paste all of it, from the first { to the last }." };
  }
  try {
    return { ok: true, task: checkTask(isRecord(raw) && raw.kind === TEMPLATE_KIND && raw.version === TEMPLATE_VERSION ? raw.task : refuse("That doesn't look like a shared task from First Step."), taken) };
  } catch (e) {
    if (e instanceof Refused) return { ok: false, message: e.message };
    return { ok: false, message: "The small things in this task go round in a loop, so it can't be added." };
  }
}

/** Check and rebuild one task. Throws Refused with plain words, or the DAG's cycle error. */
export function checkTask(v: unknown, taken: readonly string[]): Task {
  if (!isRecord(v)) return refuse("That doesn't look like a shared task from First Step.");
  if (!Array.isArray(v.steps) || v.steps.length === 0 || v.steps.length > MAX_STEPS) refuse(`A shared task needs between 1 and ${MAX_STEPS} small things.`);
  const ids = new Set<string>();
  const steps: Step[] = (v.steps as unknown[]).map((s) => {
    const base = subStep(s, ids);
    const r = s as Record<string, unknown>;
    if (!Array.isArray(r.needs) || !r.needs.every((n) => typeof n === "string" && ids.has(n) && n !== base.id)) {
      refuse("Each small thing must come after the ones it needs.");
    }
    if (r.finer !== undefined && (!Array.isArray(r.finer) || r.finer.length > MAX_FINER)) refuse("A small thing has too many smaller steps.");
    const step: Step = { ...base, needs: [...(r.needs as string[])] };
    if (Array.isArray(r.finer) && r.finer.length) step.finer = r.finer.map((f) => subStep(f, ids));
    return step;
  });
  validate(steps); // a loop throws; listing order already rules most out
  const base = typeof v.id === "string" && ID.test(v.id) ? v.id : "shared-task";
  let id = base;
  for (let n = 2; taken.includes(id); n++) id = `${base}-${n}`;
  return {
    id,
    name: words(v.name, "The task name"),
    activity: words(v.activity, "What the task is"),
    doneLine: words(v.doneLine, "The line for a finished task"),
    status: "sample",
    steps,
  };
}
