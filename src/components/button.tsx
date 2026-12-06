import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type ButtonProps = ComponentProps<"button"> & {
  /** One primary per screen. Quiet is for the gentle extras, like "Not now". */
  variant?: "primary" | "secondary" | "quiet";
};

/**
 * Every button: 56px tall (48px quiet), bold 20px text. The primary one is filled;
 * secondary has a solid edge; quiet is underlined text. Each reads without colour.
 */
export function Button({ variant = "secondary", className, type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex max-w-full items-center justify-center text-body font-bold text-balance",
        variant === "quiet"
          ? "min-h-12 min-w-12 text-fold-deep underline decoration-2 underline-offset-4 hover:decoration-[3px]"
          : "min-h-14 min-w-12 rounded-lg px-8 py-2 transition-colors duration-150 ease-out",
        variant === "primary" && "bg-fold text-on-fold hover:bg-fold-deep",
        variant === "secondary" && "border-2 border-ink bg-sheet text-ink hover:bg-paper hover:text-on-paper",
        className,
      )}
      {...props}
    />
  );
}
