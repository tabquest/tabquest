import type { ComponentProps } from 'react';
import { cn } from '../lib/cn';

/** `track` is any CSS background, such as the colours the slider picks from. */
export const Slider = ({
  className,
  track,
  ...props
}: Omit<ComponentProps<'input'>, 'type'> & { track?: string }) => (
  <input
    data-slot="slider"
    type="range"
    {...props}
    style={{ background: track ?? 'var(--input)' }}
    className={cn(
      'h-2.5 min-w-0 w-full cursor-pointer appearance-none rounded-full outline-offset-4',
      '[&::-webkit-slider-thumb]:size-6 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-4 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-[#1b2430] [&::-webkit-slider-thumb]:shadow-lift',
      '[&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-4 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-[#1b2430]',
      className,
    )}
  />
);
