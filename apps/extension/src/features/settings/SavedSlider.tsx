import { Slider } from '@tabquest/ui/slider';
import { useEffect, useRef, useState } from 'react';

const SAVE_AFTER_MS = 60;

export interface SavedSliderProps {
  label: string;
  value: number;
  max: number;
  track?: string;
  onSave: (value: number) => void;
}

/** Moves at once and saves a moment later, so dragging does not write to storage on every pixel. */
export const SavedSlider = ({ label, value, onSave, ...props }: SavedSliderProps) => {
  const [draft, setDraft] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => setDraft(value), [value]);
  const saveNow = useRef<(() => void) | null>(null);
  // Leaving within that moment must not lose the last change.
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      saveNow.current?.();
    },
    [],
  );
  const change = (next: number) => {
    setDraft(next);
    clearTimeout(timer.current);
    saveNow.current = () => {
      saveNow.current = null;
      onSave(next);
    };
    timer.current = setTimeout(() => saveNow.current?.(), SAVE_AFTER_MS);
  };
  return (
    <Slider
      aria-label={label}
      min={0}
      value={draft}
      onChange={(event) => change(Number(event.target.value))}
      {...props}
    />
  );
};
