import { Switch as SwitchPrimitive } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '../lib/cn';

export const Switch = ({ className, ...props }: ComponentProps<typeof SwitchPrimitive.Root>) => (
  <SwitchPrimitive.Root
    data-slot="switch"
    {...props}
    className={cn(
      'group inline-flex h-7 w-12 shrink-0 items-center rounded-full bg-input/70 p-0.5 transition-colors duration-200 data-[state=checked]:bg-brand',
      className,
    )}
  >
    <SwitchPrimitive.Thumb className="block h-6 w-6 rounded-full bg-white shadow-sm transition-all duration-300 ease-spring group-active:w-7 data-[state=checked]:translate-x-5 group-active:data-[state=checked]:translate-x-4 data-[state=checked]:bg-brand-foreground" />
  </SwitchPrimitive.Root>
);
