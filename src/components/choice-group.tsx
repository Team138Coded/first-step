"use client";

import { ToggleGroup } from "radix-ui";

type ChoiceGroupProps<T extends string> = {
  label: string; // the group's accessible name, e.g. "Text size"
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
};

/**
 * A row of plain-word choices, one always chosen. Radix gives it radio semantics and
 * arrow-key movement; the chosen one is filled, so it reads without colour too.
 */
export function ChoiceGroup<T extends string>({ label, value, options, onChange }: ChoiceGroupProps<T>) {
  return (
    <ToggleGroup.Root
      type="single"
      value={value}
      onValueChange={(v) => v && onChange(v as T)}
      aria-label={label}
      className="inline-flex flex-wrap gap-1 border-2 border-ink bg-sheet p-1"
    >
      {options.map((option) => (
        <ToggleGroup.Item
          key={option.value}
          value={option.value}
          className="paper-cut min-h-12 px-4 text-small font-bold text-ink transition-colors duration-150 ease-out [--notch:6px] hover:bg-paper hover:text-on-paper data-[state=on]:bg-fold data-[state=on]:text-on-fold"
        >
          {option.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
