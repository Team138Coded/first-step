import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Without this, tailwind-merge reads text-step / text-body as colours and drops them next to text-ink.
const twMerge = extendTailwindMerge({
  extend: { classGroups: { "font-size": [{ text: ["step", "heading", "body", "small", "label", "display"] }] } },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
