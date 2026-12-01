import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type PieceShape = 1 | 2 | 3 | 4 | 5;

/** Rotate through five hand-placed tilts so no two pieces in a row sit the same. */
export function pieceShape(index: number): PieceShape {
  return ((((index % 5) + 5) % 5) + 1) as PieceShape;
}

/** Literal class names so Tailwind can see them. A degree or less: placed by hand, still easy to read. */
export const PIECE_TILT: Record<PieceShape, string> = {
  1: "-rotate-1",
  2: "rotate-[0.6deg]",
  3: "-rotate-[0.4deg]",
  4: "rotate-1",
  5: "-rotate-[0.7deg]",
};

type PieceProps = {
  children: ReactNode;
  shape?: PieceShape;
  /**
   * now: the one current step (pulp white, indigo tab). known: comfortable (filled sheet).
   * growing: started (sheet with a solid ink edge). next: not yet (dashed edge on the board).
   */
  state?: "now" | "known" | "growing" | "next";
  size?: "large" | "small";
  /** Render as spans, so a piece can sit inside a button. */
  inline?: boolean;
  className?: string;
};

/**
 * A cut paper piece. State shows by fill, edge, and the indigo tab as well as colour,
 * so it reads without colour too. The lift shadow sits on the wrapper because a
 * clip-path would cut it off.
 */
export function Piece({ children, shape = 1, state = "known", size = "large", inline = false, className }: PieceProps) {
  const Box = inline ? "span" : "div";
  return (
    <Box
      className={cn(
        "relative",
        inline && "inline-block max-w-full",
        size === "large" && "w-full max-w-xl",
        state !== "next" && "paper-lift",
        state === "now" && "mt-4",
        PIECE_TILT[shape],
        className,
      )}
    >
      {state === "now" && (
        // The tab: a small indigo slip pinned above the current piece.
        <span aria-hidden className="paper-cut absolute -top-3 left-8 z-10 h-6 w-14 bg-fold" />
      )}
      <Box
        className={cn(
          "flex items-center text-balance [overflow-wrap:anywhere]",
          state !== "next" && "paper-cut",
          size === "large"
            ? "min-h-40 w-full px-7 py-9 text-left text-step font-bold sm:px-10"
            : "min-h-20 min-w-[96px] justify-center px-6 py-4 text-center text-body font-bold leading-tight",
          state === "now" && "bg-paper text-on-paper",
          state === "known" && "bg-sheet text-ink",
          state === "growing" && "border-[3px] border-ink bg-sheet text-ink",
          state === "next" && "rounded-sm border-2 border-dashed border-ink-soft text-ink",
        )}
      >
        {children}
      </Box>
    </Box>
  );
}
