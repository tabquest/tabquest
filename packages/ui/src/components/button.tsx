import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { cn } from '../lib/cn';

export const buttonVariants = cva(
  'press inline-flex shrink-0 items-center justify-center gap-2 rounded-control font-medium whitespace-nowrap select-none disabled:pointer-events-none disabled:opacity-45 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/88',
        secondary: 'bg-secondary text-foreground hover:bg-secondary/70',
        ghost: 'text-foreground hover:bg-muted',
        destructive: 'text-destructive hover:bg-destructive/12',
      },
      size: {
        default: 'h-11 px-5 text-[0.9375rem]',
        lg: 'h-13 px-7 text-base',
        sm: 'h-9 px-3.5 text-[0.9375rem]',
        icon: 'size-11',
        'icon-sm': 'size-9',
      },
    },
    defaultVariants: { variant: 'secondary', size: 'default' },
  },
);

export type ButtonProps = ComponentProps<'button'> & VariantProps<typeof buttonVariants>;

export const Button = ({ className, variant, size, ...props }: ButtonProps) => (
  <button
    type="button"
    data-slot="button"
    {...props}
    className={cn(buttonVariants({ variant, size }), className)}
  />
);

/** A button that is only an icon. `label` names it for screen readers and shows on hover. */
export const IconButton = ({
  label,
  className,
  size = 'icon',
  ...props
}: ButtonProps & { label: string }) => (
  <Button
    variant="ghost"
    aria-label={label}
    {...props}
    size={size}
    className={cn('tip text-muted-foreground hover:text-foreground', className)}
  />
);
