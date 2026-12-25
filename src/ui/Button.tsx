import type { ComponentProps } from 'react';
import { classNames } from './classNames';

const LOOKS = {
  main: 'bg-accent text-on-accent font-bold hover:brightness-105 px-5',
  line: 'border border-line bg-card text-ink hover:bg-well px-4 font-semibold',
  quiet: 'hover:bg-well px-3 font-semibold',
};

export interface ButtonProps extends ComponentProps<'button'> {
  look?: keyof typeof LOOKS;
}

export const Button = ({ look = 'line', className, ...rest }: ButtonProps) => (
  <button
    type="button"
    {...rest}
    className={classNames(
      'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg text-[15px] whitespace-nowrap transition active:translate-y-px disabled:opacity-50',
      LOOKS[look],
      className,
    )}
  />
);
