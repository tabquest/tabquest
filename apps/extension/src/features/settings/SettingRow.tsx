import { Switch } from '@tabquest/ui/switch';
import { type ReactNode, useId } from 'react';

export interface SettingRowProps {
  label: string;
  hint?: string;
  /** Gets the id that ties the label to its control. */
  children: (id: string) => ReactNode;
}

/** One setting: what it is on the left, its control on the right. */
export const SettingRow = ({ label, hint, children }: SettingRowProps) => {
  const id = useId();
  return (
    <div className="flex min-h-14 items-center justify-between gap-3 py-2">
      <div className="min-w-0">
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        {hint && <p className="mt-0.5 max-w-[44ch] text-[0.9375rem] text-muted-foreground">{hint}</p>}
      </div>
      {children(id)}
    </div>
  );
};

export interface ToggleRowProps {
  label: string;
  hint?: string;
  on: boolean;
  onChange: (on: boolean) => void;
}

export const ToggleRow = ({ on, onChange, ...rest }: ToggleRowProps) => (
  <SettingRow {...rest}>{(id) => <Switch id={id} checked={on} onCheckedChange={onChange} />}</SettingRow>
);
