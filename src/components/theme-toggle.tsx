"use client";

import { ToggleGroup } from "radix-ui";
import { useSyncExternalStore } from "react";

type Theme = "auto" | "light" | "dark";

export const THEME_KEY = "first-step-theme";
const OPTIONS: { value: Theme; label: string }[] = [
  { value: "auto", label: "Auto" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

const listeners = new Set<() => void>();

function readTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === "light" || saved === "dark" ? saved : "auto";
  } catch {
    return "auto"; // storage blocked: follow the device
  }
}

/** Auto follows the device. Light or dark pins it through data-theme on <html>. */
function setTheme(theme: Theme) {
  try {
    if (theme === "auto") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, theme);
  } catch {
    // storage blocked: the choice still applies until the page closes
  }
  if (theme === "auto") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  window.addEventListener("storage", notify);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", notify);
  };
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, readTheme, () => "auto" as const);
  return (
    <ToggleGroup.Root
      type="single"
      value={theme}
      onValueChange={(value) => value && setTheme(value as Theme)}
      aria-label="Colours"
      className="inline-flex flex-wrap rounded-[1.75rem] border-2 border-ink-soft/40 p-1"
    >
      {OPTIONS.map((option) => (
        <ToggleGroup.Item
          key={option.value}
          value={option.value}
          className="min-h-12 rounded-full px-4 text-small font-bold text-ink transition-colors duration-150 ease-out hover:bg-lagoon/10 data-[state=on]:bg-lagoon-deep data-[state=on]:text-water"
        >
          {option.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}

/** Runs before paint so a pinned theme never flashes the other one. */
export const themeScript = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
