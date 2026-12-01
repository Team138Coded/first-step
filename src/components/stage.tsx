"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import type { StageMove } from "./paper-stage";

export type { StageMove } from "./paper-stage";

/** The flat paper figure: first paint, no WebGL, or while the 3D stage loads. */
function StageFallback() {
  return (
    <div className="flex size-full items-end justify-center pb-4">
      <svg viewBox="0 0 220 120" className="h-3/4 max-h-48 [filter:drop-shadow(22px_10px_8px_var(--shadow-ink))]" aria-hidden>
        <polygon points="40,62 112,88 182,30" className="fill-paper" />
        <polygon points="112,88 182,30 196,44" className="fill-sheet" />
        <polygon points="40,62 18,40 70,70" className="fill-sheet" />
        <polygon points="112,60 150,14 86,58" className="fill-[#2b3a8c]" />
        <line x1="10" y1="108" x2="210" y2="108" className="stroke-ink" strokeWidth="2" />
      </svg>
    </div>
  );
}

const PaperStage = dynamic(() => import("./paper-stage"), { ssr: false, loading: StageFallback });

let webgl: boolean | undefined;
function hasWebGL(): boolean {
  if (webgl === undefined) {
    try {
      const c = document.createElement("canvas");
      const gl = (c.getContext("webgl2") ?? c.getContext("webgl")) as WebGLRenderingContext | null;
      // Software rendering (no GPU) can't keep a live scene smooth; the flat figure is kinder there.
      const info = gl?.getExtension("WEBGL_debug_renderer_info");
      const renderer = gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
      gl?.getExtension("WEBGL_lose_context")?.loseContext(); // release the probe context
      webgl = !!gl && !/swiftshader|llvmpipe|software|basic render/i.test(renderer);
    } catch {
      webgl = false;
    }
  }
  return webgl;
}
const never = () => () => {};

/**
 * The live paper stage above the step: decorative, hidden from screen readers. Falls
 * back to a flat paper figure without WebGL; with less motion it stays still.
 */
export function Stage({
  figureKey,
  variant = 0,
  move = "swap",
  reduce,
  className,
}: {
  figureKey: string;
  variant?: number;
  move?: StageMove;
  reduce: boolean;
  className?: string;
}) {
  const canRender = useSyncExternalStore(never, hasWebGL, () => false);
  return (
    // The stage: a pool of lamp light on the kraft, and the ledge's edge along the bottom.
    <div
      aria-hidden
      className={cn(
        "relative h-[clamp(7.5rem,16vh,22rem)] w-full overflow-hidden border-b-[3px] border-ink/60 sm:h-[clamp(10.5rem,30vh,22rem)]",
        "bg-[radial-gradient(ellipse_50%_70%_at_50%_45%,var(--lamp),transparent_72%)]",
        className,
      )}
    >
      {canRender ? <PaperStage figureKey={figureKey} variant={variant} move={move} reduce={reduce} /> : <StageFallback />}
    </div>
  );
}
