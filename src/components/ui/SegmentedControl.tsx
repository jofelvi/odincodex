"use client";

import { cn } from "@/lib/cn";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  /** Language of the label, when it differs from the page (e.g. "EN" in the language switch). */
  lang?: string;
}

interface SegmentedControlProps<T extends string> {
  /** Accessible name of the group. */
  label: string;
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  /** Extra classes for every option button (e.g. a fixed width). */
  optionClassName?: string;
}

/** A row of mutually exclusive toggle buttons (aria-pressed), styled as one pill. */
export default function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
  optionClassName,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("flex items-center rounded-lg border border-line p-0.5 text-sm", className)}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            lang={option.lang}
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "min-h-11 min-w-11 rounded-md px-2 font-semibold transition-colors duration-150 ease-[ease]",
              active ? "bg-surface-raised text-parchment" : "text-mist hover:text-parchment",
              optionClassName,
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
