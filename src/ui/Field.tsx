import { type ComponentProps, type ReactNode, useId } from 'react';
import { Input } from './inputs';

export interface FieldProps {
  label: string;
  hint?: string;
  /** Gets the id that ties the label to its control. */
  children: (id: string) => ReactNode;
}

export const Field = ({ label, hint, children }: FieldProps) => {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-semibold">
        {label}
      </label>
      {children(id)}
      {hint && <p className="mt-1 text-sm text-soft">{hint}</p>}
    </div>
  );
};

/** A short label beside its field, for one-line forms. */
export const InlineField = ({ label, ...rest }: ComponentProps<'input'> & { label: string }) => {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <label htmlFor={id} className="shrink-0 font-semibold">
        {label}
      </label>
      <Input {...rest} id={id} />
    </div>
  );
};
