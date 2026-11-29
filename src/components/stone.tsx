import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type StoneShape = 1 | 2 | 3 | 4 | 5;

/** Rotate through the five outlines so no two stones in a row look the same. */
export function stoneShape(index: number): StoneShape {
  return ((((index % 5) + 5) % 5) + 1) as StoneShape;
}

/** Literal class names so Tailwind can see them. */
export const STONE_RADIUS: Record<StoneShape, string> = {
  1: "rounded-stone-1",
  2: "rounded-stone-2",
  3: "rounded-stone-3",
  4: "rounded-stone-4",
  5: "rounded-stone-5",
};

type StoneProps = {
  children: ReactNode;
  shape?: StoneShape;
  /**
   * now: the one current stone (gold, ringed). known: a comfortable stone (filled).
   * growing: started, not yet comfortable (solid outline). next: not yet (dashed outline).
   */
  state?: "now" | "known" | "growing" | "next";
  size?: "large" | "small";
  /** Render as spans, so a stone can sit inside a button. */
  inline?: boolean;
  className?: string;
};

/**
 * A stepping stone. State is carried by fill, outline, and rings as well as colour,
 * so it reads without colour too.
 */
export function Stone({ children, shape = 1, state = "known", size = "large", inline = false, className }: StoneProps) {
  const radius = STONE_RADIUS[shape];
  const Box = inline ? "span" : "div";
  return (
    // The wrapper is exactly the stone's size, so the rings stay concentric at any width.
    <Box
      className={cn(
        "relative isolate",
        inline && "inline-block",
        size === "large" && "max-w-md",
        state === "now" && (size === "large" ? "m-[24px]" : "m-[16px]"),
        className,
      )}
    >
      {state === "now" && <Rings radius={radius} size={size} />}
      <Box
        className={cn(
          "flex items-center justify-center text-center font-bold text-balance [overflow-wrap:anywhere]",
          radius,
          size === "large"
            ? "min-h-56 w-full px-6 py-12 text-step sm:px-10"
            : "min-h-24 min-w-24 px-6 py-5 text-body leading-tight",
          state === "now" && "bg-stone-now text-on-stone-now",
          state === "known" && "bg-stone text-ink",
          state === "growing" && "border-2 border-lagoon bg-pool text-ink",
          state === "next" && "border-2 border-dashed border-ink-soft text-ink",
        )}
      >
        {children}
      </Box>
    </Box>
  );
}

/**
 * Two thin concentric rings behind the current stone, in the stone's own outline.
 * Pixel insets: the rings are ornament and shouldn't grow with the text size.
 */
function Rings({ radius, size }: { radius: string; size: "large" | "small" }) {
  const near = size === "large" ? "-inset-[12px]" : "-inset-[8px]";
  const far = size === "large" ? "-inset-[24px]" : "-inset-[16px]";
  return (
    <>
      <span aria-hidden className={cn("absolute -z-10 border-[1.5px] border-lagoon/40", near, radius)} />
      <span aria-hidden className={cn("absolute -z-10 border-[1.5px] border-lagoon/20", far, radius)} />
    </>
  );
}
