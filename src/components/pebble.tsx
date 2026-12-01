"use client";

import { useState, type ComponentProps, type MouseEvent } from "react";
import { cn } from "@/lib/utils";

type PebbleProps = ComponentProps<"button"> & {
  /** One primary (the crank) per screen. Quiet is for the gentle extras, like "Not now". */
  variant?: "primary" | "secondary" | "quiet";
};

/**
 * A paper tab button: 56px tall (48px quiet), bold 20px text. The primary one is the
 * crank: an indigo slip with a crank that turns once when pressed (still, with less
 * motion). The notch and fill sit on an inner span so the focus ring and the lift
 * shadow aren't cut off by the clip-path.
 */
export function Pebble({ variant = "secondary", className, type = "button", children, onClick, ...props }: PebbleProps) {
  const [turns, setTurns] = useState(0);

  if (variant === "quiet") {
    return (
      <button
        type={type}
        onClick={onClick}
        className={cn(
          "inline-flex min-h-12 min-w-12 items-center text-body font-bold text-fold-deep underline decoration-2 underline-offset-4 hover:decoration-[3px]",
          className,
        )}
        {...props}
      >
        {children}
      </button>
    );
  }

  function press(e: MouseEvent<HTMLButtonElement>) {
    if (variant === "primary") setTurns((n) => n + 1);
    onClick?.(e);
  }

  return (
    <button
      type={type}
      onClick={press}
      className={cn(
        "group inline-flex min-h-14 min-w-12 max-w-full text-body font-bold transition-[translate,filter] duration-150 ease-out",
        "paper-lift motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0.5",
        className,
      )}
      {...props}
    >
      <span
        className={cn(
          "paper-cut flex w-full min-w-0 items-center justify-center gap-3 py-2 text-balance",
          variant === "primary"
            ? "bg-fold pr-3 pl-8 text-on-fold group-hover:bg-fold-deep"
            : "border-2 border-ink bg-sheet px-8 text-ink group-hover:bg-paper group-hover:text-on-paper",
        )}
      >
        {children}
        {variant === "primary" && <Crank key={turns} turning={turns > 0} />}
      </span>
    </button>
  );
}

/**
 * The crank: a paper disc on its axle with a long arm and a handle knob, set on the
 * slip's end like the drive of an automaton. Remounted per press, so each press turns it once.
 */
function Crank({ turning }: { turning: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 44 44"
      className={cn("size-[44px] shrink-0", turning && "motion-safe:animate-[crank-turn_0.6s_cubic-bezier(0.23,1,0.32,1)]")}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
    >
      <circle cx="22" cy="22" r="13" strokeWidth="2.5" strokeDasharray="3 3.2" />
      <circle cx="22" cy="22" r="4" strokeWidth="2.5" />
      <path d="M22 22 L35 10" strokeWidth="4" />
      <circle cx="36" cy="9" r="4.5" fill="currentColor" strokeWidth="0" />
    </svg>
  );
}
