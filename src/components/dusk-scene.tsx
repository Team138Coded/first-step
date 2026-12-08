"use client";

import { useId, type ReactNode } from "react";
import { useSettings } from "@/lib/store/settings";
import { cn } from "@/lib/utils";
import { Wren, type WrenMood } from "./wren";

/** Lantern places along the branch (viewBox units). Seven fit on any screen width. */
const LANTERNS = [70, 112, 150, 196, 236, 280, 330];

/**
 * The frame every story screen shares (DESIGN.md 10): the old tree at dusk across the top,
 * lanterns hanging from its branch, Wren on the branch. Decorative and aria-hidden; the
 * white sheet below holds every word and button. `lit` lanterns glow; the rest are pale
 * and stay visible (lanterns never go out). `bubble` is Wren's line, shown as plain text
 * on a solid panel, never on the gradient.
 */
export function DuskScene({
  lit = 0,
  mood = "calm",
  idle = false,
  bubble,
  night = false,
  className,
}: {
  lit?: number;
  mood?: WrenMood;
  idle?: boolean;
  bubble?: ReactNode;
  night?: boolean;
  className?: string;
}) {
  const id = useId();
  // Younger tone: same world, larger Wren (DESIGN.md 9).
  const [{ tone }] = useSettings();
  const shown = Math.min(lit, LANTERNS.length);
  return (
    <div className={cn("relative w-full overflow-hidden", className)}>
      <svg viewBox="0 0 400 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" className="block h-44 w-full sm:h-52">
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
        <rect width="400" height="170" fill={`url(#${id}sky)`} />
        <path d="M-10 150 Q120 112 230 132 T410 124 V180 H-10 Z" fill="var(--hill)" />
        {/* The branch: from the trunk at the left, across the top. */}
        <path d="M-6 30 Q60 18 140 34 T300 30 Q350 26 406 40" fill="none" stroke="var(--bark)" strokeWidth="12" strokeLinecap="round" />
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
      </svg>
      <Wren mood={mood} idle={idle} className={cn("absolute top-3 right-[8%]", tone === "younger" ? "h-28 w-28 sm:h-36 sm:w-36" : "h-24 w-24 sm:h-28 sm:w-28")} />
      {bubble && (
        <div className="absolute bottom-3 left-4 max-w-[62%] rounded-[var(--radius-card)] bg-card px-4 py-2 text-body text-ink shadow-[0_2px_8px_var(--shadow-ink)] sheet-edge sm:left-6">
          {bubble}
        </div>
      )}
    </div>
  );
}
