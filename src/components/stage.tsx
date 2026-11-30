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
        <polygon points="112,60 150,14 86,58" className="fill-fold" />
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
      webgl = !!(c.getContext("webgl2") ?? c.getContext("webgl"));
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
    <div aria-hidden className={cn("relative h-[clamp(13rem,36vh,22rem)] w-full overflow-hidden", className)}>
      {canRender ? <PaperStage figureKey={figureKey} variant={variant} move={move} reduce={reduce} /> : <StageFallback />}
    </div>
  );
}
