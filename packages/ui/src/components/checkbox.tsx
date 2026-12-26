import type { ComponentProps } from 'react';
import { cn } from '../lib/cn';

/** A round tick that draws itself. A real checkbox underneath, so forms and screen readers just work. */
export const Checkbox = ({ className, ...props }: Omit<ComponentProps<'input'>, 'type'>) => (
  <span
    data-slot="checkbox"
    className={cn('press relative grid size-5.5 shrink-0 place-items-center', className)}
  >
    <input
      type="checkbox"
      {...props}
      className="peer absolute inset-0 cursor-pointer appearance-none rounded-full border-[1.5px] border-input transition-colors duration-200 checked:border-brand checked:bg-brand hover:border-brand"
    />
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="pointer-events-none relative size-3.5 fill-none stroke-brand-foreground stroke-[2.4] [stroke-dasharray:14] [stroke-dashoffset:14] opacity-0 transition-[stroke-dashoffset] duration-300 ease-out peer-checked:[stroke-dashoffset:0] peer-checked:opacity-100"
    >
      <path d="M3 8.5 6.5 12 13 4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </span>
);
