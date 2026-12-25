import type { ComponentProps } from 'react';
import { classNames } from './classNames';

export interface IconButtonProps extends ComponentProps<'button'> {
  /** Both the tooltip and the name screen readers use. */
  label: string;
}

export const IconButton = ({ label, className, ...rest }: IconButtonProps) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    {...rest}
    className={classNames(
      'grid size-11 shrink-0 place-items-center rounded-lg text-soft transition hover:bg-well hover:text-ink',
      className,
    )}
  />
);
