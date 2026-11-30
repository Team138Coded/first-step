import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type VoiceButtonProps = Omit<ComponentProps<"button">, "children"> & {
  listening?: boolean;
};

/**
 * The talk button: a square paper piece. Listening shows three ways, not by colour
 * alone: the indigo fill, the visible word ("Talk" or "Listening"), and aria-pressed.
 * The accessible name stays "Talk" so voice control and screen readers always find it.
 */
export function VoiceButton({ listening = false, className, ...props }: VoiceButtonProps) {
  return (
    <div className={cn("inline-flex flex-wrap items-center gap-4", className)}>
      <button
        type="button"
        aria-pressed={listening}
        aria-label="Talk"
        className="group inline-flex size-16 paper-lift"
        {...props}
      >
        <span
          className={cn(
            "paper-cut flex size-full items-center justify-center border-2 border-ink transition-colors duration-150 ease-out",
            listening ? "bg-fold text-on-fold" : "bg-sheet text-ink group-hover:bg-paper group-hover:text-on-paper",
          )}
        >
          <MicIcon />
        </span>
      </button>
      {/* A visible word for the state, so it never relies on colour or the icon alone. */}
      <span aria-hidden className="font-stencil text-label uppercase">
        {listening ? "Listening" : "Talk"}
      </span>
    </div>
  );
}

function MicIcon() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="size-7"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0" />
      <path d="M12 17.5V21" />
    </svg>
  );
}
