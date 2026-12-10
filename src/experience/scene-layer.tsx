"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { SCENES, type SceneId } from "./scenes";
import { useExperience } from "./use-experience";

/*
 * The experience layer: a full-bleed scene behind the page. Decoration only
 * (aria-hidden, no pointer events): every word lives in the content layer. The scene's
 * colour tone paints first and stays if the picture fails, so the page always looks
 * finished. In Moving the still drifts slowly (no video: DESIGN.md 12). As a backdrop
 * (baseline, lessons) it is blurred and never moves.
 */
export function SceneLayer({ scene, backdrop = false }: { scene: SceneId; backdrop?: boolean }) {
  const { experience, animate } = useExperience();
  const moving = experience === "cinematic" && !backdrop;
  const { frame } = SCENES[scene];
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-board">
      <AnimatePresence initial={false}>
        <motion.div
          key={scene}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: animate && !backdrop ? 0.8 : 0, ease: "easeInOut" }}
          style={{ background: SCENES[scene].tone }}
        >
          <Poster scene={scene} backdrop={backdrop} className={cn(moving && "scene-drift", backdrop ? "scale-110 blur-md" : frame)} />
        </motion.div>
      </AnimatePresence>
      {/* A soft veil keeps the scene quiet behind the words. */}
      <div className={cn("absolute inset-0", backdrop ? "bg-board/55" : "bg-board/20")} />
    </div>
  );
}

/** The still at the width the screen needs. A blurred backdrop only needs a tiny one. */
function Poster({ scene, backdrop, className }: { scene: SceneId; backdrop: boolean; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null; // the tone underneath is the fallback
  const base = SCENES[scene].image;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- pre-encoded WebPs in /public; the optimiser would only re-encode them
    <img
      src={backdrop ? `${base}-64.webp` : `${base}-960.webp`}
      srcSet={backdrop ? undefined : `${base}-960.webp 960w, ${base}-1920.webp 1920w`}
      sizes={backdrop ? undefined : "100vw"}
      alt=""
      decoding="async"
      fetchPriority="low"
      onError={() => setFailed(true)}
      className={cn("size-full object-cover", className)}
    />
  );
}
