import { useRef } from 'react';
import { Button } from './Button';

export interface FilePickerProps {
  label: string;
  accept: string;
  onPick: (file: File) => void;
}

export const FilePicker = ({ label, accept, onPick }: FilePickerProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button onClick={() => inputRef.current?.click()}>{label}</Button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        hidden
        aria-label={label}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = ''; // So the same file can be picked again.
          if (file) onPick(file);
        }}
      />
    </>
  );
};
