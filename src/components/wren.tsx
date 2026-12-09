"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/** Wren's five expressions (DESIGN.md 6). Worried appears only in the Storm chapter. */
export type WrenMood = "calm" | "curious" | "cheering" | "worried" | "sleepy";

const line = { stroke: "var(--ink)", strokeLinecap: "round", strokeLinejoin: "round", fill: "none" } as const;
const outlined = { stroke: "var(--ink)", strokeWidth: 3 } as const;

/**
 * Wren, drawn in code from art/wren-sheet.svg. Decorative by default: the words around her
 * carry the meaning, so she is aria-hidden. Give `label` where she stands alone (the
 * character sheet) and she becomes an image with that alt text. `idle` adds the slow blink
 * and head tilt; `still` turns all movement off (reduced motion and Calm movement already do).
 * `size` sets width and height in pixels; otherwise the className sizes her. A tap makes her
 * blink; it does nothing else.
 */
export function Wren({
  mood = "calm",
  idle = false,
  still = false,
  size,
  label,
  className,
}: {
  mood?: WrenMood;
  idle?: boolean;
  still?: boolean;
  size?: number;
  label?: string;
  className?: string;
}) {
  const [blinks, setBlinks] = useState(0);
  const tilt = mood === "curious" ? 8 : 0;
  const wings =
    mood === "cheering"
      ? [{ cx: 38, cy: 92, rx: 14, ry: 28, r: -35 }, { cx: 162, cy: 92, rx: 14, ry: 28, r: 35 }]
      : mood === "worried"
        ? [{ cx: 52, cy: 128, rx: 13, ry: 24, r: 25 }, { cx: 148, cy: 128, rx: 13, ry: 24, r: -25 }]
        : [{ cx: 40, cy: 120, rx: 13, ry: 26, r: -12 }, { cx: 160, cy: 120, rx: 13, ry: 26, r: 12 }];

  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      focusable="false"
      className={cn("overflow-visible", className)}
      onPointerDown={() => setBlinks((n) => n + 1)}
    >
      <g className={cn(idle && !still && "wren-tilt")} style={{ transformOrigin: "100px 160px" }}>
        <g transform={`rotate(${tilt} 100 110)`}>
          <path d="M100 46 Q94 36 88 38 M100 46 Q104 34 112 36" {...line} strokeWidth={3} />
          <path d="M82 166 L82 178 M74 178 L90 178 M118 166 L118 178 M110 178 L126 178" {...line} strokeWidth={3.5} />
          {wings.map((w) => (
            <ellipse key={w.cx} cx={w.cx} cy={w.cy} rx={w.rx} ry={w.ry} transform={`rotate(${w.r} ${w.cx} ${w.cy})`} fill="var(--wing)" {...outlined} />
          ))}
          <ellipse cx="100" cy="108" rx="62" ry="60" fill="var(--lavender)" {...outlined} />
          <ellipse cx="100" cy="132" rx="38" ry="32" fill="var(--bg)" />
          <circle cx="66" cy="116" r="8" fill="var(--peach)" />
          <circle cx="134" cy="116" r="8" fill="var(--peach)" />
          {/* A new key restarts the blink animation on each tap. */}
          <g key={blinks} className={cn(!still && (idle || blinks) ? "wren-blink" : undefined)} style={{ transformOrigin: "100px 98px" }}>
            <Eyes mood={mood} />
          </g>
          <path d="M93 107 L107 107 L100 118 Z" fill="var(--beak)" stroke="var(--ink)" strokeWidth={2.5} strokeLinejoin="round" />
          <path d="M56 142 Q100 164 144 142 L142 156 Q100 178 58 156 Z" fill="var(--mint)" {...outlined} strokeLinejoin="round" />
          <path d="M126 160 L134 184 L148 180 L140 156 Z" fill="var(--mint)" {...outlined} strokeLinejoin="round" />
        </g>
        {mood === "sleepy" && <path d="M150 52 L166 52 L150 68 L166 68" {...line} strokeWidth={3.5} />}
        {mood === "cheering" && (
          <path d="M22 40 L26 50 L36 54 L26 58 L22 68 L18 58 L8 54 L18 50Z" fill="var(--peach)" stroke="var(--ink)" strokeWidth={2} />
        )}
      </g>
    </svg>
  );
}

function Eyes({ mood }: { mood: WrenMood }) {
  if (mood === "cheering")
    return (
      <>
        <path d="M72 100 Q80 90 88 100" {...line} strokeWidth={4} />
        <path d="M112 100 Q120 90 128 100" {...line} strokeWidth={4} />
      </>
    );
  if (mood === "sleepy")
    return (
      <>
        <path d="M72 98 Q80 106 88 98" {...line} strokeWidth={4} />
        <path d="M112 98 Q120 106 128 98" {...line} strokeWidth={4} />
      </>
    );
  const r = mood === "curious" ? 6 : 5;
  return (
    <>
      <circle cx="80" cy="98" r={r} fill="var(--ink)" />
      <circle cx="120" cy="98" r={r} fill="var(--ink)" />
      <circle cx="82" cy="96" r="1.8" fill="var(--bg)" />
      <circle cx="122" cy="96" r="1.8" fill="var(--bg)" />
      {mood === "curious" && <path d="M112 84 Q120 78 128 82" {...line} strokeWidth={3.5} />}
      {mood === "worried" && (
        <>
          <path d="M72 84 L88 80" {...line} strokeWidth={3.5} />
          <path d="M128 84 L112 80" {...line} strokeWidth={3.5} />
        </>
      )}
    </>
  );
}
