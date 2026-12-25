import { type RefObject, useEffect } from 'react';

type Shortcuts = Record<string, RefObject<HTMLElement | null>>;

const isTyping = (target: EventTarget | null) =>
  target instanceof Element && target.closest('input, textarea, select, dialog') !== null;

/** One key moves the cursor to a field. Quiet while someone is typing or a dialog is open. */
export const useFocusShortcuts = (shortcuts: Shortcuts): void => {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || isTyping(event.target)) return;
      const field = shortcuts[event.key.toLowerCase()];
      if (!field) return;
      event.preventDefault();
      field.current?.focus();
    };
    addEventListener('keydown', onKeyDown);
    return () => removeEventListener('keydown', onKeyDown);
  }, [shortcuts]);
};
