import type { ComponentProps } from 'react';
import { cn } from '../lib/cn';

/** A small light beside something new. Says "New" when pointed at and to screen readers. */
export const NewLight = ({ className, ...props }: ComponentProps<'span'>) => (
  <span
    data-slot="new-light"
    title="New"
    {...props}
    className={cn('size-2 shrink-0 rounded-full bg-brand ring-3 ring-brand/25', className)}
  >
    <span className="sr-only">New</span>
  </span>
);

export const Kbd = ({ className, ...props }: ComponentProps<'kbd'>) => (
  <kbd
    data-slot="kbd"
    {...props}
    className={cn(
      'grid h-6 min-w-6 place-items-center rounded-sm bg-muted px-1.5 font-sans text-sm text-muted-foreground',
      className,
    )}
  />
);
