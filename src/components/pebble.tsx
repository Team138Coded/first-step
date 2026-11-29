import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type PebbleProps = ComponentProps<"button"> & {
  /** One primary pebble per screen. Quiet is for the gentle extras, like "Not now". */
  variant?: "primary" | "secondary" | "quiet";
};

const VARIANTS = {
  primary: "min-h-14 px-8 bg-lagoon text-water hover:bg-lagoon-deep",
  secondary: "min-h-14 px-8 border-2 border-lagoon text-lagoon-deep hover:bg-lagoon/10",
  quiet: "min-h-12 px-5 text-lagoon-deep underline decoration-2 underline-offset-4 hover:bg-lagoon/10",
};

/** A pill button: 56px tall (48px quiet), bold 20px text (large text, so 4.5:1 meets AAA). */
export function Pebble({ variant = "secondary", className, type = "button", ...props }: PebbleProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex min-w-12 items-center justify-center rounded-full text-body font-bold",
        "transition-[background-color,scale] duration-150 ease-out motion-safe:active:scale-[0.97]",
        VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
}
