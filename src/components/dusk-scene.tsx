"use client";

import { useId, type ReactNode } from "react";
import { useSettings } from "@/lib/store/settings";
import { cn } from "@/lib/utils";
import type { Neighbour } from "@/data/story";
import { Heron, Magpie, Sparrow } from "./characters/neighbours";
import { HelperArt } from "./characters/person";
import { Wren, type WrenMood } from "./wren";

/** Lantern places along the branch (viewBox units), kept left of Wren so she never hides one. */
const LANTERNS = [30, 67, 104, 141, 178, 215, 252];

/**
 * The frame every story screen shares (DESIGN.md 10): the old tree at dusk across the top,
 * lanterns hanging from its branch, Wren on the branch. Decorative and aria-hidden; the
 * white sheet below holds every word and button. `lit` lanterns glow; the rest are pale
 * and stay visible (lanterns never go out). `bubble` is Wren's line, shown as plain text
 * on a solid panel, never on the gradient.
 */
/** Raindrops, slanted by the wind, tiled every 60 units down so the fall loops without a seam. */
const RAIN: readonly (readonly [number, number])[] = Array.from({ length: 22 }, (_, i) => i).flatMap((i) =>
  [-60, 0, 60, 120, 180].map((row) => [-20 + i * 21 + (i % 3) * 6, row + ((i * 23) % 60)] as const),
);

export function DuskScene({
  lit = 0,
  mood = "calm",
  idle = false,
  bubble,
  night = false,
  helper = false,
  short = false,
  rain = false,
  neighbour,
  listening = false,
  className,
}: {
  lit?: number;
  mood?: WrenMood;
  idle?: boolean;
  bubble?: ReactNode;
  night?: boolean;
  /** The Helper, the friend at the foot of the tree, waving (DESIGN.md 7.2). */
  helper?: boolean;
  /** A lower frame on phones, for screens whose text needs the room (a lesson). */
  short?: boolean;
  /** Rain blown in on the wind, for the Storm. Falls slowly; holds still with less motion. */
  rain?: boolean;
  /** A neighbour standing on the hill, on a visit. */
  neighbour?: Neighbour;
  /** The microphone is on: Wren leans in to listen. */
  listening?: boolean;
  className?: string;
}) {
  const id = useId();
  // Younger tone: same world, larger Wren (DESIGN.md 9).
  const [{ tone }] = useSettings();
  const shown = Math.min(lit, LANTERNS.length);
  // A long line wraps to five rows on a phone; a taller frame keeps the bubble below the lanterns.
  const long = typeof bubble === "string" && bubble.length > 70;
  return (
    <div className={cn("relative w-full overflow-hidden", className)}>
      {/* The whole scene always shows, centred at the top; sky, hill and branch run on past its edges.
          With a line to say, the frame is taller so the bubble sits on the hill, below the lanterns. */}
      <svg viewBox="0 0 400 170" preserveAspectRatio="xMidYMin meet" overflow="visible" aria-hidden="true" focusable="false" className={cn("block w-full", bubble ? (long ? "h-72 sm:h-60" : "h-60") : short ? "h-32 sm:h-52" : "h-44 sm:h-52")}>
        <defs>
          <linearGradient id={`${id}sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--sky-top)" />
            <stop offset="1" stopColor={night ? "var(--sky-top)" : "var(--sky-low)"} />
          </linearGradient>
          <radialGradient id={`${id}glow`}>
            <stop offset="0" stopColor="var(--lantern-lit)" stopOpacity="0.55" />
            <stop offset="1" stopColor="var(--lantern-lit)" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x="-1200" width="2800" height="170" fill={`url(#${id}sky)`} />
        <rect x="-1200" y="-400" width="2800" height="400" fill="var(--sky-top)" />
        {/* Both ends leave the curves level, so wide screens show no step where they run on. */}
        <path d="M-1200 150 L-40 150 C60 150 120 112 230 132 S360 140 440 136 L1600 136 V600 H-1200 Z" fill="var(--hill)" />
        {/* The branch: from the trunk at the left, across the top. */}
        <path d="M-1200 26 L-40 26 Q60 18 140 34 T300 30 Q350 26 420 30 L1600 30" fill="none" stroke="var(--bark)" strokeWidth="12" strokeLinecap="round" />
        <path d="M180 32 Q196 14 214 10" fill="none" stroke="var(--bark)" strokeWidth="6" strokeLinecap="round" />
        {LANTERNS.map((x, i) => {
          const on = i < shown;
          const y = 52 + (i % 3) * 8;
          return (
            <g key={x}>
              <line x1={x} y1={y - 22} x2={x} y2={y - 8} stroke="var(--bark)" strokeWidth="2" />
              {on && <circle cx={x} cy={y + 4} r="22" fill={`url(#${id}glow)`} className="lantern-glow" />}
              <rect
                x={x - 8}
                y={y - 8}
                width="16"
                height="22"
                rx="7"
                fill={on ? "var(--lantern-lit)" : "var(--lantern-rest)"}
                stroke="var(--ink)"
                strokeWidth="2"
                className="lantern"
              />
              <line x1={x - 5} y1={y + 3} x2={x + 5} y2={y + 3} stroke="var(--ink)" strokeWidth="1.2" opacity="0.5" />
            </g>
          );
        })}
        {rain && (
          <g className="rain" stroke="var(--ink)" strokeWidth="1.5" strokeLinecap="round" opacity="0.35">
            {RAIN.map(([x, y]) => (
              <line key={`${x},${y}`} x1={x} y1={y} x2={x - 7} y2={y + 14} />
            ))}
          </g>
        )}
        {neighbour && (
          <svg x="38" y="92" width="64" height="72" overflow="visible">
            {{ sparrow: <Sparrow />, heron: <Heron />, magpie: <Magpie /> }[neighbour]}
          </svg>
        )}
        {helper && (
          <svg x="322" y="116" width="42" height="55" viewBox="0 0 200 260" overflow="visible">
            <HelperArt />
          </svg>
        )}
      </svg>
      {/* Wren and her line sit over the drawn scene, which is at most about 490px wide. */}
      <div className="absolute inset-y-0 left-1/2 w-full max-w-[490px] -translate-x-1/2">
        <Wren mood={mood} idle={idle} cue={shown} listening={listening} className={cn("absolute top-3 right-[8%]", tone === "younger" ? "h-28 w-28 sm:h-36 sm:w-36" : "h-24 w-24 sm:h-28 sm:w-28")} />
        {bubble && (
          <div className="absolute bottom-7 left-4 max-w-[62%] rounded-[var(--radius-card)] bg-card px-4 py-2 text-body text-ink shadow-[0_2px_8px_var(--shadow-ink)] sheet-edge">
            {bubble}
          </div>
        )}
      </div>
    </div>
  );
}
