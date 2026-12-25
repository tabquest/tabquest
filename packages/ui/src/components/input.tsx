import { ChevronDownIcon } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '../lib/cn';

const FIELD =
  'min-w-0 w-full max-w-full rounded-md border border-transparent bg-muted px-3.5 text-base text-foreground transition-colors placeholder:text-muted-foreground hover:border-border focus-visible:-outline-offset-1 disabled:opacity-45';

export const Input = ({ className, ...props }: ComponentProps<'input'>) => (
  <input data-slot="input" autoComplete="off" {...props} className={cn(FIELD, 'h-11', className)} />
);

export const Textarea = ({ className, ...props }: ComponentProps<'textarea'>) => (
  <textarea data-slot="textarea" {...props} className={cn(FIELD, 'py-2.5', className)} />
);

/** The browser's own menu: best on touch and with a screen reader, and nothing to load. */
export const NativeSelect = ({ className, ...props }: ComponentProps<'select'>) => (
  <span data-slot="native-select" className="relative block min-w-0">
    <select
      {...props}
      className={cn(FIELD, 'h-11 appearance-none pr-10 text-ellipsis [&_option]:bg-popover', className)}
    />
    <ChevronDownIcon
      aria-hidden
      size={18}
      className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground"
    />
  </span>
);
