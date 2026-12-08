"use client";

import { useState } from "react";
import { MOMENTS, type MomentId } from "@/data/story";
import { useStory } from "@/lib/store/story";
import { Button } from "./button";
import { StoryMoment } from "./story-moment";

/** Story gallery (DESIGN.md 10.12): replay any moment already seen, with its words. */
export function StoryGallery() {
  const [log] = useStory();
  const [open, setOpen] = useState<MomentId>();
  const seen = (Object.keys(MOMENTS) as MomentId[]).filter((id) => log?.seen[id]);
  return (
    <div className="mx-auto w-full max-w-page px-5 py-6 sm:px-0">
      <h1 className="text-heading font-bold">Story gallery</h1>
      <p className="mt-1 text-ink-muted">Sample story, until a specialist reviews it.</p>
      {log && seen.length === 0 && <p className="mt-5">No story moments yet. They appear as you finish small things.</p>}
      <ul className="mt-5 flex flex-col gap-3">
        {seen.map((id) => (
          <li key={id} className="flex flex-col gap-3 rounded-[var(--radius-card)] bg-card px-5 py-4 sheet-edge sm:flex-row sm:items-center">
            <span className="min-w-0 flex-1">
              <span className="block font-bold">{MOMENTS[id].title}</span>
              <span className="text-ink-muted">{MOMENTS[id].line}</span>
            </span>
            <Button onClick={() => setOpen(id)}>
              Play<span className="sr-only"> {MOMENTS[id].title}</span>
            </Button>
          </li>
        ))}
      </ul>
      {open && <StoryMoment id={open} onClose={() => setOpen(undefined)} />}
    </div>
  );
}
