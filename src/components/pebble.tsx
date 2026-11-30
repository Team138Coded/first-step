import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type PebbleProps = ComponentProps<"button"> & {
  /** One primary (the crank) per screen. Quiet is for the gentle extras, like "Not now". */
  variant?: "primary" | "secondary" | "quiet";
};

/**
 * A paper tab button: 56px tall (48px quiet), bold 20px text. The primary one is the
 * crank: an indigo slip with a pin. The notch and fill sit on an inner span so the
 * focus ring and the lift shadow aren't cut off by the clip-path.
 */
export function Pebble({ variant = "secondary", className, type = "button", children, ...props }: PebbleProps) {
  if (variant === "quiet") {
    return (
      <button
        type={type}
        className={cn(
          "inline-flex min-h-12 min-w-12 items-center px-5 text-body font-bold text-fold-deep underline decoration-2 underline-offset-4 hover:decoration-[3px]",
          className,
        )}
        {...props}
      >
        {children}
      </button>
    );
  }
  return (
    <button
      type={type}
      className={cn(
        "group inline-flex min-h-14 min-w-12 text-body font-bold transition-[translate,filter] duration-150 ease-out",
        "paper-lift motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0.5",
        className,
      )}
      {...props}
    >
      <span
        className={cn(
          "paper-cut flex w-full items-center justify-center gap-3 px-8",
          variant === "primary"
            ? "bg-fold text-on-fold group-hover:bg-fold-deep"
            : "border-2 border-ink bg-sheet text-ink group-hover:bg-paper group-hover:text-on-paper",
        )}
      >
        {children}
        {variant === "primary" && (
          // The crank's pin: a small paper rivet, decoration only.
          <span aria-hidden className="size-3 shrink-0 rounded-full border-2 border-on-fold" />
        )}
      </span>
    </button>
  );
}
