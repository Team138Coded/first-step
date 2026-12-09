"use client";

import { useCallback, useSyncExternalStore } from "react";
import { tasks as sampleTasks } from "@/data";
import { checkTask, readTemplate } from "@/lib/engine/share";
import type { Task } from "@/lib/engine/types";
import { persisted } from "./persisted";

/** Tasks added from shared templates. Kept in this browser only, like everything else. */
export type Library = { version: 1; tasks: Task[] };

const EMPTY: Library = { version: 1, tasks: [] };

/** Trust boundary: every saved task is checked again the same way as a pasted template. */
function isLibrary(v: unknown): v is Library {
  if (typeof v !== "object" || v === null || (v as Library).version !== 1 || !Array.isArray((v as Library).tasks)) return false;
  try {
    (v as Library).tasks.forEach((t, i) => checkTask(t, (v as Library).tasks.slice(0, i).map((x) => x.id)));
    return true;
  } catch {
    return false;
  }
}

const store = persisted("first-step-library", isLibrary);
const read = () => store.get() ?? EMPTY;

/** The sample tasks and the added ones: the list every task screen and the scheduler use. */
let all: Task[] = sampleTasks;
let allFrom: Library | undefined;
export function allTasks(): readonly Task[] {
  const lib = store.get();
  if (lib !== allFrom) {
    allFrom = lib;
    all = [...sampleTasks, ...(lib?.tasks ?? [])];
  }
  return all;
}

/** Every task, sample and added; the sample list during server render. */
export function useAllTasks(): readonly Task[] {
  return useSyncExternalStore(store.subscribe, allTasks, () => sampleTasks);
}

/** The added tasks, and ways to add one from a pasted template or remove one. */
export function useLibrary() {
  const state = useSyncExternalStore(store.subscribe, read, () => undefined);

  const add = useCallback((text: string) => {
    const result = readTemplate(text, allTasks().map((t) => t.id));
    if (result.ok) store.set({ ...read(), tasks: [...read().tasks, result.task] });
    return result;
  }, []);

  const remove = useCallback((id: string) => store.set({ ...read(), tasks: read().tasks.filter((t) => t.id !== id) }), []);

  return [state, add, remove] as const;
}
