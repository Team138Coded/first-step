"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { tasks, topics } from "@/data";
import { demoFrames } from "@/lib/engine/demo";
import { pathStones, type PathStone } from "@/lib/engine/path";
import { useLessMotion } from "@/lib/store/settings";
import { Pebble } from "./pebble";
import { Stage } from "./stage";
import { Piece, pieceShape } from "./piece";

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
      <h1 className="pt-6 font-stencil text-display font-bold uppercase">Demo</h1>
      <p className="mt-3 max-w-prose">
        A week with First Step, sped up. Step through it at your own pace. Nothing here changes anyone&apos;s saved steps.
      </p>


      <p className="mt-8 font-stencil text-label font-bold uppercase">{frame.day}: what Sam sees</p>
      <Stage
        figureKey={frame.step}
        variant={index}
        move={frame.marks.includes("smaller") ? "smaller" : "done"}
        reduce={reduce}
        className="h-[clamp(10rem,28vh,17rem)]"
      />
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
            <Piece state="now" shape={pieceShape(index)} className="min-w-0 flex-1">
              {frame.step}
            </Piece>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* The one quiet line of narration. Announced, so screen reader users follow along. */}
      <p aria-live="polite" className="mt-4 min-h-[4.5em] max-w-prose text-ink-soft">
        {frame.line}
      </p>

      <div className="mt-6 flex flex-col items-start gap-4">
        {last ? (
          <Pebble variant="primary" onClick={() => router.push("/onboarding")}>
            Try it yourself
          </Pebble>
        ) : (
          <Pebble variant="primary" onClick={() => setIndex(index + 1)}>
            Next
          </Pebble>
        )}
        <div className="flex flex-wrap gap-x-8">
          {index > 0 && (
            <Pebble variant="quiet" onClick={() => setIndex(index - 1)}>
              Back
            </Pebble>
          )}
          {index > 0 && (
            <Pebble variant="quiet" onClick={() => setIndex(0)}>
              Start over
            </Pebble>
          )}
        </div>
      </div>

      <section aria-labelledby="demo-path" className="mt-12">
        <h2 id="demo-path" className="font-stencil text-heading font-bold uppercase">
          {`Sam's path`}
        </h2>
        <ol className="mt-4 flex flex-wrap items-start gap-3">
          <AnimatePresence initial={false}>
            {stones.map((stone, i) => (
              <motion.li
                key={stone.topic.id}
                layout={!reduce}
                initial={{ opacity: 0, scale: reduce ? 1 : 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={fade}
              >
                {/* The step stone above is the one gold stone; path stones show their state by outline and fill. */}
                <Piece size="small" shape={pieceShape(i + 1)} state={stone.state === "comfortable" ? "known" : stone.state}>
                  {stone.topic.name}
                </Piece>
                <span className="sr-only">, {STATE_WORDS[stone.state]}</span>
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>
      </section>
    </div>
  );
}
