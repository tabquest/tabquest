import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

export interface SegmentedProps<T extends string> {
  /** Names the group for screen readers. */
  label: string;
  value: T;
  options: readonly { value: T; name: ReactNode }[];
  onChange: (value: T) => void;
  className?: string;
}

/** A few short choices side by side, with one picked. Real radio buttons, so the arrow keys work. */
export const Segmented = <T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: SegmentedProps<T>) => (
  <div
    data-slot="segmented"
    role="radiogroup"
    aria-label={label}
    className={cn('grid auto-cols-fr grid-flow-col gap-1 rounded-control bg-muted p-1', className)}
  >
    {options.map((option) => (
      <label
        key={option.value}
        className="press grid min-h-9 place-items-center rounded-control px-2 text-center text-[0.9375rem] font-medium text-muted-foreground outline-ring hover:text-foreground has-checked:bg-secondary has-checked:text-foreground has-focus-visible:outline-2"
      >
        <input
          type="radio"
          name={label}
          className="sr-only"
          checked={option.value === value}
          onChange={() => onChange(option.value)}
        />
        {option.name}
      </label>
    ))}
  </div>
);
