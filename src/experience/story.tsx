"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/button";
import { SceneChoice } from "@/components/pref-controls";
import { cn } from "@/lib/utils";
import { SceneLayer } from "./scene-layer";
import { SCENES, type SceneId } from "./scenes";
import { useExperience } from "./use-experience";

/** One beat of a story: a scene behind, and a heading and words in front. */
export type Beat = { id: string; scene: SceneId; heading: string; children: ReactNode };

/*
 * The content layer of a story screen. The words, buttons, and scene descriptions are
 * all here, as plain HTML that works with every input and with media off.
 *
 * - Cinematic and Calm: the beats sit one under another and scroll normally. The beat
 *   in view picks the scene behind (crossfading in Cinematic, swapping in Calm).
 *   Scrolling is never taken over.
 * - Step: one beat at a time, with Back and Next. Focus moves to the new heading.
 *
 * Step mode is controlled by the parent (`beat`, `onBeat`) so its voice commands can
 * move through the beats too.
 */
export function Story({ beats, beat, onBeat }: { beats: Beat[]; beat: number; onBeat: (i: number) => void }) {
  const { experience } = useExperience();
  const step = experience === "step";
  const [inView, setInView] = useState(0);
  const sections = useRef<(HTMLElement | null)[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  const lastBeat = useRef(beat);

  // Which beat is in view, for the scene behind. Only when the beats are stacked.
  useEffect(() => {
    if (step || beats.length < 2) return;
    const watch = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setInView(Number((e.target as HTMLElement).dataset.beat));
      },
      { threshold: 0.55 },
    );
    sections.current.forEach((s) => s && watch.observe(s));
    return () => watch.disconnect();
  }, [step, beats.length]);

  // Step mode: a new beat (by button or by voice) moves focus to its heading, so a screen reader reads it.
  useEffect(() => {
    if (step && lastBeat.current !== beat) heading.current?.focus();
    lastBeat.current = beat;
  }, [beat, step]);

  const current = Math.min(beat, beats.length - 1);
  const shown = step ? [beats[current]] : beats;
  const sceneNow = beats[step ? current : Math.min(inView, beats.length - 1)].scene;

  return (
    <div className="relative flex flex-1 flex-col">
      <SceneLayer scene={sceneNow} />
      {shown.map((b, i) => {
        const index = step ? current : i;
        const Heading = step || index === 0 ? "h1" : "h2";
        return (
          <section
            key={b.id}
            ref={(el) => {
              sections.current[index] = el;
            }}
            data-beat={index}
            aria-labelledby={`beat-${b.id}`}
            className={cn("flex items-end px-6 pt-10 pb-4 sm:px-12", step || beats.length === 1 ? "flex-1" : "min-h-[75svh]")}
          >
            <div className="w-full max-w-prose rounded-xl bg-sheet px-6 py-8 text-ink sm:px-10">
              <Heading
                id={`beat-${b.id}`}
                ref={step ? heading : undefined}
                tabIndex={step ? -1 : undefined}
                className="text-heading font-bold outline-none"
              >
                {b.heading}
              </Heading>
              <div className="mt-4">{b.children}</div>
              {step && beats.length > 1 && (
                <div className="mt-8 flex flex-wrap gap-4">
                  {current > 0 && <Button onClick={() => onBeat(current - 1)}>Back</Button>}
                  {current < beats.length - 1 && <Button onClick={() => onBeat(current + 1)}>Next</Button>}
                </div>
              )}
              <details className="mt-6 text-small">
                <summary className="flex min-h-12 cursor-pointer items-center font-bold text-fold-deep underline decoration-2 underline-offset-4">
                  Describe this scene
                </summary>
                <p className="mt-2">{SCENES[b.scene].description}</p>
              </details>
            </div>
          </section>
        );
      })}
      {/* After the words in reading order, so the heading always comes first. */}
      <div data-chrome className="flex justify-end px-6 pb-6 sm:px-12">
        <div className="rounded-lg bg-sheet p-2">
          <SceneChoice />
        </div>
      </div>
    </div>
  );
}
