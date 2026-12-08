"use client";

import Link from "next/link";
import { tasks } from "@/data";
import { localDay, useTodaySnapshot } from "@/lib/store/today";
import { cn } from "@/lib/utils";

const FILLS = ["bg-peach", "bg-mint", "bg-sky", "bg-blush", "bg-lavender"];

/**
 * Tasks (DESIGN.md 10.4): every little job as a pastel card. The whole card opens Today,
 * where the scheduler picks the step. State is an icon and a word, never colour alone.
 */
export function TasksScreen() {
  const state = useTodaySnapshot();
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
          return (
            <li key={task.id}>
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
            </li>
          );
        })}
      </ul>
    </div>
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
