import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type PebbleProps = ComponentProps<"button"> & {
  /** One primary pebble per screen. */
  variant?: "primary" | "secondary";
};

/** A pill button: 56px tall, bold 20px text (large text, so 4.5:1 meets AAA). */
export function Pebble({ variant = "secondary", className, type = "button", ...props }: PebbleProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex min-h-14 min-w-12 items-center justify-center rounded-full px-8 text-body font-bold",
        "transition-[background-color,scale] duration-150 ease-out motion-safe:active:scale-[0.97]",
        variant === "primary"
          ? "bg-lagoon text-water hover:bg-lagoon-deep"
          : "border-2 border-lagoon text-lagoon-deep hover:bg-lagoon/10",
        className,
      )}
      {...props}
    />
  );
}
