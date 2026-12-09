import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** What every character takes. Without `label` a character is decorative and hidden from screen readers. */
export type CharacterProps = { size?: number; label?: string; className?: string };

/** The ink outline every character shares (DESIGN.md 6: dark plum, 2-3px). */
export const outlined = { stroke: "var(--ink)", strokeWidth: 3, strokeLinejoin: "round" } as const;
export const line = { stroke: "var(--ink)", strokeLinecap: "round", strokeLinejoin: "round", fill: "none" } as const;

export function CharacterFrame({ viewBox, size, label, className, children }: CharacterProps & { viewBox: string; children: ReactNode }) {
  const [, , w, h] = viewBox.split(" ").map(Number);
  return (
    <svg
      viewBox={viewBox}
      width={size}
      height={size && Math.round((size * h) / w)}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      focusable="false"
      className={cn("overflow-visible", className)}
    >
      {children}
    </svg>
  );
}

/** Calm dot eyes with a small light catch, as on Wren. */
export function DotEyes({ x1, x2, y, r = 5 }: { x1: number; x2: number; y: number; r?: number }) {
  return (
    <>
      <circle cx={x1} cy={y} r={r} fill="var(--ink)" />
      <circle cx={x2} cy={y} r={r} fill="var(--ink)" />
      <circle cx={x1 + 2} cy={y - 2} r={r * 0.36} fill="var(--bg)" />
      <circle cx={x2 + 2} cy={y - 2} r={r * 0.36} fill="var(--bg)" />
    </>
  );
}
