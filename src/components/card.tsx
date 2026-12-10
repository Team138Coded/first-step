import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A card (DESIGN.md 4): white, 24px radius, 20px padding, flat and never tilted, one thing
 * on it. `ahead` is for something not here yet: a dashed edge and no fill. In high contrast
 * every card gets an ink edge (sheet-edge).
 */
export function Card({ children, ahead = false, className }: { children: ReactNode; ahead?: boolean; className?: string }) {
  return (
    <div
      className={cn(
        "flex min-h-32 w-full max-w-xl items-center rounded-[var(--radius-card)] px-5 py-5 text-step font-bold text-balance [overflow-wrap:anywhere] sm:px-6",
        ahead ? "border-2 border-dashed border-ink-soft" : "sheet-edge bg-card text-ink shadow-[0_2px_8px_var(--shadow-ink)]",
        className,
      )}
    >
      {children}
    </div>
  );
}
