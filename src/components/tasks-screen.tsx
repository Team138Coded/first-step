"use client";

import Link from "next/link";
import { useState } from "react";
import { toTemplate } from "@/lib/engine/share";
import type { Task } from "@/lib/engine/types";
import { useAllTasks, useLibrary } from "@/lib/store/library";
import { localDay, useTodaySnapshot } from "@/lib/store/today";
import { cn } from "@/lib/utils";
import { Button } from "./button";

const FILLS = ["bg-peach", "bg-mint", "bg-sky", "bg-blush", "bg-lavender"];

/**
 * Tasks (DESIGN.md 10.4): every little job as a pastel card. The whole card opens Today,
 * where the scheduler picks the step. State is an icon and a word, never colour alone.
 */
export function TasksScreen() {
  const state = useTodaySnapshot();
  const tasks = useAllTasks();
  const [library, , remove] = useLibrary();
  const today = state && state.day === localDay() ? state : undefined;
  return (
    <div className="mx-auto w-full max-w-page px-5 py-6 sm:px-0">
      <h1 className="text-heading font-bold">Your tasks</h1>
      <p className="mt-1 text-ink-muted">Sample tasks, until a specialist reviews them.</p>
      <ul className="mt-5 flex flex-col gap-4">
        {tasks.map((task, i) => {
          const done = today?.finishedToday.includes(task.id);
          const started = !done && !!today && today.lastStarted[task.id] === today.day;
          const status = done ? "Done today" : started ? "In progress" : "Not started";
          const added = library?.tasks.some((t) => t.id === task.id);
          return (
            <li key={task.id} className="flex flex-col gap-1">
              <Link
                href="/today"
                className={cn("flex min-h-24 items-center gap-4 rounded-[var(--radius-card)] p-5 text-ink sheet-edge", FILLS[i % FILLS.length])}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-body font-bold">{task.name}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-2 text-ink-muted">
                    <span className="rounded-[var(--radius-pill)] bg-card px-3 text-label font-bold text-ink">{task.steps.length} small things</span>
                    <span className="text-label font-bold text-ink">{status}</span>
                  </span>
                </span>
                <StateIcon state={done ? "done" : started ? "started" : "new"} />
              </Link>
              {added && (
                <Button variant="quiet" className="self-start" onClick={() => remove(task.id)}>
                  Remove<span className="sr-only"> {task.name}</span>
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      <ShareTasks tasks={tasks} splits={state?.splits ?? {}} />
    </div>
  );
}

const FIELD = "w-full min-w-0 border-2 border-ink bg-paper px-3 py-2 text-body text-on-paper";

/**
 * Task-library sharing (PRODUCT.md): copy a task as a template, with the smaller steps this
 * person uses built in, or add a task someone else shared. Plain words, no story here.
 */
function ShareTasks({ tasks, splits }: { tasks: readonly Task[]; splits: Record<string, string[]> }) {
  const [, add] = useLibrary();
  const [chosen, setChosen] = useState(tasks[0]?.id ?? "");
  const [made, setMade] = useState("");
  const [pasted, setPasted] = useState("");
  const [note, setNote] = useState("");
  const [copied, setCopied] = useState(false);

  function make() {
    const task = tasks.find((t) => t.id === chosen);
    if (!task) return;
    setMade(JSON.stringify(toTemplate(task, splits[task.id] ?? []), null, 2));
    setCopied(false);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(made);
      setCopied(true);
    } catch {
      setCopied(false); // the text box is still there to select and copy by hand
    }
  }

  function addPasted() {
    const result = add(pasted);
    setNote(result.ok ? `Added "${result.task.name}". It is at the end of your tasks.` : result.message);
    if (result.ok) setPasted("");
  }

  return (
    <details className="mt-8">
      <summary className="flex min-h-12 cursor-pointer items-center font-bold text-accent underline decoration-2 underline-offset-4">
        Share or add a task
      </summary>
      <div className="mt-4 flex flex-col gap-8">
        <section aria-labelledby="share-heading" className="flex flex-col gap-3">
          <h2 id="share-heading" className="font-bold">Share a task</h2>
          <p>
            This makes a copy of a task, with the smaller steps you use. Your name, your progress and your history are not
            in it.
          </p>
          <label className="grid gap-1">
            <span className="text-small text-ink-soft">Task to share</span>
            <select value={chosen} onChange={(e) => setChosen(e.target.value)} className={cn(FIELD, "min-h-12")}>
              {tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <div>
            <Button onClick={make}>Make a copy to share</Button>
          </div>
          {made && (
            <>
              <div className="flex flex-wrap items-center gap-4">
                <Button variant="primary" onClick={copy}>
                  Copy
                </Button>
                <a
                  href={`data:application/json;charset=utf-8,${encodeURIComponent(made)}`}
                  download={`${chosen}-task.json`}
                  className="inline-flex min-h-12 items-center font-bold text-accent underline decoration-2 underline-offset-4"
                >
                  Save as a file
                </a>
              </div>
              <p aria-live="polite">{copied ? "Copied. Send it to the other person." : ""}</p>
              <label className="grid gap-1">
                <span className="text-small text-ink-soft">Or select all of this text and copy it yourself</span>
                <textarea readOnly value={made} rows={3} className={cn(FIELD, "font-mono text-small")} onFocus={(e) => e.currentTarget.select()} />
              </label>
            </>
          )}
        </section>
        <section aria-labelledby="add-heading" className="flex flex-col gap-3">
          <h2 id="add-heading" className="font-bold">Add a shared task</h2>
          <label className="grid gap-1">
            <span className="text-small text-ink-soft">Paste the copy someone sent you</span>
            <textarea value={pasted} onChange={(e) => setPasted(e.target.value)} rows={6} className={cn(FIELD, "font-mono text-small")} />
          </label>
          <div>
            <Button onClick={addPasted}>
              Add this task
            </Button>
          </div>
          <p aria-live="polite">{note}</p>
          <p className="text-small text-ink-soft">Shared tasks are samples too, until a specialist reviews them.</p>
        </section>
      </div>
    </details>
  );
}

/** A lantern: lit when done, half when in progress, resting when not started. Decorative. */
function StateIcon({ state }: { state: "new" | "started" | "done" }) {
  return (
    <svg viewBox="0 0 32 40" aria-hidden="true" focusable="false" className="h-12 w-10 shrink-0">
      <line x1="16" y1="2" x2="16" y2="9" stroke="var(--ink)" strokeWidth="2" />
      <rect x="5" y="9" width="22" height="28" rx="9" fill={state === "done" ? "var(--lantern-lit)" : "var(--card)"} stroke="var(--ink)" strokeWidth="2.5" />
      {state === "started" && <path d="M5.5 25 H26.5 V28 a9 9 0 0 1 -9 9 h-3 a9 9 0 0 1 -9 -9 Z" fill="var(--lantern-lit)" />}
      {state === "done" && <path d="M11 23 l4 4 7 -8" fill="none" stroke="var(--ink)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}
