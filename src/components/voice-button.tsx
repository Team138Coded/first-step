import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type VoiceButtonProps = Omit<ComponentProps<"button">, "children"> & {
  listening?: boolean;
};

/**
 * The talk button. Listening is shown four ways, not by colour alone: the fill,
 * the two rings, the visible word ("Talk" or "Listening"), and aria-pressed. The accessible
 * name stays "Talk" so voice control and screen readers always find it.
 */
export function VoiceButton({ listening = false, className, ...props }: VoiceButtonProps) {
  return (
    <div className={cn("inline-flex flex-wrap items-center gap-4", className)}>
      <span className="relative isolate inline-flex">
        {listening && (
          <>
            <span aria-hidden className="absolute -inset-[8px] -z-10 rounded-stone-3 border-[1.5px] border-lagoon/40" />
            <span aria-hidden className="absolute -inset-[16px] -z-10 rounded-stone-3 border-[1.5px] border-lagoon/20" />
          </>
        )}
        <button
          type="button"
          aria-pressed={listening}
          aria-label="Talk"
          className={cn(
            "inline-flex size-16 items-center justify-center rounded-stone-3 border-2 border-lagoon",
            "transition-colors duration-150 ease-out",
            listening ? "bg-lagoon text-water" : "text-lagoon-deep hover:bg-lagoon/10",
          )}
          {...props}
        >
          <MicIcon />
        </button>
      </span>
      {/* A visible word for the state, so it never relies on colour or the icon alone. */}
      <span aria-hidden className="text-small font-bold text-ink">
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
