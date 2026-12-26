import { Input } from '@tabquest/ui/input';
import { type ComponentProps, useState } from 'react';

export interface SavedInputProps extends Omit<ComponentProps<'input'>, 'onChange' | 'value'> {
  value: string;
  /** Resolves to whether it was saved. */
  onSave: (value: string) => Promise<boolean>;
}

/** Saves when you leave the field, so there is no Save button to forget. Shows the saved value until you type. */
export const SavedInput = ({ value, onSave, ...rest }: SavedInputProps) => {
  /** null while there is nothing unsaved. */
  const [typed, setTyped] = useState<string | null>(null);
  const save = async () => {
    if (typed === null) return;
    const next = typed.trim();
    if (next === value || (await onSave(next))) setTyped(null);
  };
  return (
    <Input
      {...rest}
      value={typed ?? value}
      onChange={(event) => setTyped(event.target.value)}
      onBlur={() => void save()}
      onKeyDown={(event) => {
        if (event.key === 'Enter') void save();
      }}
    />
  );
};
