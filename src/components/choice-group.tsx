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
      className="inline-flex flex-wrap gap-1 rounded-lg border-2 border-ink bg-sheet p-1"
    >
      {options.map((option) => (
        <ToggleGroup.Item
          key={option.value}
          value={option.value}
          className="min-h-12 rounded-md px-4 text-small font-bold text-ink transition-colors duration-150 ease-out hover:bg-paper hover:text-on-paper data-[state=on]:bg-fold data-[state=on]:text-on-fold data-[state=on]:underline data-[state=on]:decoration-2 data-[state=on]:underline-offset-4"
        >
          {option.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
