import { type ReactNode, useId } from 'react';

export interface FieldProps {
  label: string;
  hint?: string;
  /** Gets the id that ties the label to its control. */
  children: (id: string) => ReactNode;
}

export const Field = ({ label, hint, children }: FieldProps) => {
  const id = useId();
  return (
    <div data-slot="field" className="grid min-w-0 grid-cols-1 content-start gap-1.5">
      <label htmlFor={id} className="text-[0.9375rem] font-medium">
        {label}
      </label>
      {children(id)}
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
};
