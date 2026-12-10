"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Button } from "@/components/button";
import { SceneChoice } from "@/components/pref-controls";
import { cn } from "@/lib/utils";
import { DuskScene } from "@/components/dusk-scene";
import { useExperience } from "./use-experience";

/** One beat of a story: a heading and words on the white sheet. */
export type Beat = { id: string; heading: string; children: ReactNode };

/*
 * A story screen in the DESIGN.md 10 frame: the dusk scene at the top (decorative), and one
 * white sheet below that holds every word and button.
 *
 * - Moving and Still: the beats sit one under another and scroll normally. In Moving Wren
 *   blinks and breathes; in Still nothing moves.
 * - Step: one beat at a time, with Back and Next. Focus moves to the new heading.
 *
 * Step mode is controlled by the parent (`beat`, `onBeat`) so its voice commands can
 * move through the beats too.
 */
export function Story({ beats, beat, onBeat }: { beats: Beat[]; beat: number; onBeat: (i: number) => void }) {
  const { experience } = useExperience();
  const step = experience === "step";
  const heading = useRef<HTMLHeadingElement>(null);
  const lastBeat = useRef(beat);

  // Step mode: a new beat (by button or by voice) moves focus to its heading, so a screen reader reads it.
  useEffect(() => {
    if (step && lastBeat.current !== beat) heading.current?.focus();
    lastBeat.current = beat;
  }, [beat, step]);

  const current = Math.min(beat, beats.length - 1);
  const shown = step ? [beats[current]] : beats;

  return (
    <div className="flex flex-1 flex-col">
      <DuskScene idle={experience === "cinematic"} />
      <div className="relative z-10 -mt-5 flex flex-1 flex-col rounded-t-[var(--radius-lg)] bg-card px-5 py-8 text-ink shadow-[0_-4px_16px_var(--shadow-ink)] sm:px-10">
        {shown.map((b, i) => {
          const Heading = step || i === 0 ? "h1" : "h2";
          return (
            <section key={b.id} aria-labelledby={`beat-${b.id}`} className={cn("mx-auto w-full max-w-prose", i > 0 && "mt-12")}>
              <Heading id={`beat-${b.id}`} ref={step ? heading : undefined} tabIndex={step ? -1 : undefined} className="text-heading font-bold outline-none">
                {b.heading}
              </Heading>
              <div className="mt-4">{b.children}</div>
              {step && beats.length > 1 && (
                <div className="mt-8 flex flex-wrap gap-4">
                  {current > 0 && <Button onClick={() => onBeat(current - 1)}>Back</Button>}
                  {current < beats.length - 1 && <Button onClick={() => onBeat(current + 1)}>Next</Button>}
                </div>
              )}
            </section>
          );
        })}
        {/* After the words in reading order, so the heading always comes first. */}
        <div data-chrome className="mx-auto mt-12 w-full max-w-prose">
          <SceneChoice />
        </div>
      </div>
    </div>
  );
}
