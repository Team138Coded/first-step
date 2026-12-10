"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { tasks, topics } from "@/data";
import { demoFrames } from "@/lib/engine/demo";
import { pathStones, type PathStone } from "@/lib/engine/path";
import { useLessMotion } from "@/lib/store/settings";
import { Button } from "./button";
import { DuskScene } from "./dusk-scene";
import { Card } from "./card";
import { cn } from "@/lib/utils";

// Built once from the real rules. Pure and the same for every visitor.
const FRAMES = demoFrames(tasks, topics);

const STATE_WORDS: Record<PathStone["state"], string> = {
  comfortable: "comfortable",
  growing: "growing",
  next: "next when ready",
};

/** Demo mode: a simulated week, one moment at a time. Never touches anyone's saved data. */
export function DemoScreen() {
  const [index, setIndex] = useState(0);
  const reduce = useLessMotion();
  const router = useRouter();
  const frame = FRAMES[index];
  const last = index === FRAMES.length - 1;
  const stones = pathStones(topics, frame.mastery, frame.formats);
  const fade = { duration: reduce ? 0.15 : 0.25 };

  return (
    <div className="mx-auto w-full max-w-page px-6 pt-2 pb-16 sm:px-12">
      <h1 className="pt-6 text-display font-bold">Demo</h1>
      <p className="mt-3 max-w-prose">
        A week with First Step, sped up. Step through it at your own pace. Nothing here changes anyone&apos;s saved steps.
      </p>


      <p className="mt-8 text-label font-bold">{frame.day}: what Sam sees</p>
      {/* A lantern for each moment of the week so far; Wren is curious when a step was made smaller. */}
      <DuskScene lit={index + 1} mood={frame.marks.includes("smaller") ? "curious" : "cheering"} idle={!reduce} className="mt-2" />
      <div className="relative">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={frame.step}
            initial={{ opacity: 0, x: reduce ? 0 : 32 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            transition={fade}
            className="flex justify-center"
          >
            <Card className="min-w-0 flex-1">
              <span className="text-step font-bold">{frame.step}</span>
            </Card>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* The one quiet line of narration. Announced, so screen reader users follow along. */}
      <p aria-live="polite" className="mt-4 min-h-[4.5em] max-w-prose text-ink-soft">
        {frame.line}
      </p>

      <div className="mt-6 flex flex-col items-start gap-4">
        {last ? (
          <Button variant="primary" onClick={() => router.push("/setup")}>
            Try it yourself
          </Button>
        ) : (
          <Button variant="primary" onClick={() => setIndex(index + 1)}>
            Next
          </Button>
        )}
        <div className="flex flex-wrap gap-x-8">
          {index > 0 && (
            <Button variant="quiet" onClick={() => setIndex(index - 1)}>
              Back
            </Button>
          )}
          {index > 0 && (
            <Button variant="quiet" onClick={() => setIndex(0)}>
              Start over
            </Button>
          )}
        </div>
      </div>

      <section aria-labelledby="demo-path" className="mt-12">
        <h2 id="demo-path" className="text-heading font-bold">
          {`Sam's path`}
        </h2>
        <ol className="mt-4 flex flex-wrap items-start gap-3">
          <AnimatePresence initial={false}>
            {stones.map((stone) => (
              <motion.li
                key={stone.topic.id}
                layout={!reduce}
                initial={{ opacity: 0, scale: reduce ? 1 : 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={fade}
              >
                {/* Each subject says its state in words; a dashed edge marks the ones not started. */}
                <span
                  className={cn(
                    "inline-flex min-h-12 flex-wrap items-center gap-x-2 rounded-[var(--radius-pill)] px-4 py-2 font-bold",
                    stone.state === "next" ? "border-2 border-dashed border-ink-soft" : "sheet-edge bg-card shadow-[0_2px_8px_var(--shadow-ink)]",
                  )}
                >
                  {stone.topic.name}
                  <span className="font-normal text-ink-soft">{STATE_WORDS[stone.state]}</span>
                </span>
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>
      </section>
    </div>
  );
}
