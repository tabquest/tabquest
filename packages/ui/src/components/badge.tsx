import type { ComponentProps } from 'react';
import { cn } from '../lib/cn';

export const Badge = ({ className, ...props }: ComponentProps<'span'>) => (
  <span
    data-slot="badge"
    {...props}
    className={cn(
      'inline-flex h-5.5 animate-in items-center rounded-full bg-brand px-2 text-sm font-semibold text-brand-foreground duration-500 zoom-in-50 fade-in-0',
      className,
    )}
  />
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
