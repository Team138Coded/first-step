"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import { SCENES, type SceneId } from "./scenes";
import { useExperience } from "./use-experience";

/*
 * The experience layer: a full-bleed scene behind the page. Decoration only
 * (aria-hidden, no pointer events): every word lives in the content layer. The scene's
 * colour tone paints first and stays if the picture fails, so the page always looks
 * finished. In Cinematic a scene with a clip plays it, muted and looping, over its still;
 * a scene without one drifts slowly. As a backdrop (baseline, lessons) it is blurred and
 * never moves.
 */
export function SceneLayer({ scene, backdrop = false }: { scene: SceneId; backdrop?: boolean }) {
  const { experience, animate } = useExperience();
  const moving = experience === "cinematic" && !backdrop;
  const { clip, frame } = SCENES[scene];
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
          <Poster scene={scene} backdrop={backdrop} className={cn(moving && !clip && "scene-drift", backdrop ? "scale-110 blur-md" : frame)} />
          {moving && clip && <Clip src={clip} className={frame} />}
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

/**
 * The scene's loop, over its still. It starts after the page is ready, never on a
 * connection that asks to save data, and fades in once it is playing; if it fails or
 * stalls, the still underneath simply stays. The Moving/Still switch is its pause.
 */
function Clip({ src, className }: { src: string; className?: string }) {
  const allowed = useSyncExternalStore(noChange, savesNoData, () => false);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!allowed || failed) return null;
  return (
    <video
      autoPlay
      muted
      loop
      playsInline
      disablePictureInPicture
      disableRemotePlayback
      preload="auto"
      tabIndex={-1}
      onTimeUpdate={() => setPlaying(true)} // fires while frames advance; "playing" can fire before React listens
      className={cn("absolute inset-0 size-full object-cover transition-opacity duration-700", playing ? "opacity-100" : "opacity-0", className)}
    >
      <source src={`${src}.webm`} type='video/webm; codecs="av01.0.05M.08"' />
      {/* When no source plays, the error fires on the last source, not the video. */}
      <source src={`${src}.mp4`} type="video/mp4" onError={() => setFailed(true)} />
    </video>
  );
}

const noChange = () => () => {};
const savesNoData = () => !(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
