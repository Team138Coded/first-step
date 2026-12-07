import { ancestors, split, validate, type DagNode } from "./dag.ts";
import { genericSplit } from "./decay.ts";
import type { Authored } from "./friction.ts";

/** A step as authored in the task data. `finer` are its own smaller steps, done in order. */
export type SmallStep = { id: string; label: string; alt: string; ease: Authored };
export type TaskStep = SmallStep & { needs: string[]; finer?: SmallStep[] };
export type TaskType = { id: string; name: string; steps: TaskStep[]; ladder?: string[] };

/** A node of one person's version of a task: the shared template plus their splits. */
export type PlanNode = DagNode & {
  label: string;
  alt: string;
  ease: Authored;
  level: number; // granularity: 0 = authored step, 1 = smaller step
  parent?: string; // the step it was split from
};

/** The template as DAG nodes, checked for cycles. O(V + E). */
export function templateNodes(task: TaskType): PlanNode[] {
  const nodes = task.steps.map((s) => ({ id: s.id, needs: s.needs, label: s.label, alt: s.alt, ease: s.ease, level: 0 }));
  validate(nodes);
  return nodes;
}

/** The smaller steps that replace `step`: its authored ones in order, or the generic split. */
export function smallerSteps(step: TaskStep): PlanNode[] {
  if (step.finer?.length) {
    return step.finer.map((f, i) => ({ ...f, needs: i === 0 ? [] : [step.finer![i - 1].id], level: 1, parent: step.id }));
  }
  return genericSplit(step.id).map((g) => ({
    id: g.id,
    needs: g.needs,
    label: g.original ? step.label : g.label,
    alt: g.original ? step.alt : g.label,
    ease: g.original ? step.ease : { vague: 0, physical: 1, novel: 0, sensory: 0 },
    level: 1,
    parent: step.id,
  }));
}

/**
 * This person's DAG for a task: the shared template with every step in `splitIds` replaced
 * by its smaller steps. The template is never changed (the per-user overlay, ALGORITHMS.md 1).
 */
export function personalNodes(task: TaskType, splitIds: readonly string[]): PlanNode[] {
  let nodes = templateNodes(task);
  for (const id of splitIds) {
    const step = task.steps.find((s) => s.id === id);
    if (step && nodes.some((n) => n.id === id)) nodes = split(nodes, id, smallerSteps(step));
  }
  return nodes;
}

/** The ladder of MVT entry points: authored, or every step in list order. */
export const ladderOf = (task: TaskType): string[] => (task.ladder?.length ? task.ladder : task.steps.map((s) => s.id));

/** The node that stands for template step `id`: itself, or its first smaller step if split. */
export function entryNode(nodes: readonly PlanNode[], id: string): string | undefined {
  if (nodes.some((n) => n.id === id)) return id;
  return nodes.find((n) => n.parent === id && !n.needs.some((p) => nodes.find((x) => x.id === p)?.parent === id))?.id;
}

/** Steps treated as done when the task starts at MVT `level` (1-based): all the entry builds on. */
export function startingDone(task: TaskType, nodes: readonly PlanNode[], level: number): Set<string> {
  const ladder = ladderOf(task);
  const entry = entryNode(nodes, ladder[Math.min(Math.max(level, 1), ladder.length) - 1]);
  return entry ? ancestors(nodes, entry) : new Set();
}

/** The template step a node belongs to: itself, or the step it was split from. */
export const templateId = (n: PlanNode): string => n.parent ?? n.id;
