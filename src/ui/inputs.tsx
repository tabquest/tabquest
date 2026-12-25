import type { ComponentProps } from 'react';
import { classNames } from './classNames';

const BOX = 'w-full rounded-lg border border-line bg-well px-3 py-2 text-ink placeholder:text-soft';

export const Input = ({ className, ...rest }: ComponentProps<'input'>) => (
  <input autoComplete="off" {...rest} className={classNames(BOX, 'min-h-10', className)} />
);

export const TextArea = ({ className, ...rest }: ComponentProps<'textarea'>) => (
  <textarea {...rest} className={classNames(BOX, className)} />
);

export const Select = ({ className, ...rest }: ComponentProps<'select'>) => (
  <select {...rest} className={classNames(BOX, 'min-h-10', className)} />
);
