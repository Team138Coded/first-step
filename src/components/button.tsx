import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type ButtonProps = ComponentProps<"button"> & {
  /** One primary per screen. Quiet is for the gentle extras, like "Not now". */
  variant?: "primary" | "secondary" | "quiet";
};

/**
 * Every button (DESIGN.md 5): 56px tall, 20px radius, full width on phones. Primary is
 * accent fill with white text; secondary is white with an ink outline; quiet is underlined
 * text. Each reads without colour.
 */
export function Button({ variant = "secondary", className, type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex max-w-full items-center justify-center text-body font-bold text-balance",
        variant === "quiet"
          ? "min-h-12 min-w-12 px-2 text-accent underline decoration-2 underline-offset-4 hover:decoration-[3px]"
          : "min-h-14 w-full rounded-[20px] px-8 py-2 transition-[background-color,box-shadow] duration-150 ease-out sm:w-auto",
        variant === "primary" && "bg-accent text-on-accent shadow-[0_2px_8px_var(--shadow-ink)] hover:shadow-[0_4px_14px_var(--shadow-ink)]",
        variant === "secondary" && "border-2 border-ink bg-card text-ink hover:bg-lavender",
        className,
      )}
      {...props}
    />
  );
}
