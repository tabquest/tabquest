import { useRef } from 'react';

/** Ignores a second submit while the first is still saving, so a double Enter never makes two. */
export const useSingleSave = (): ((work: () => Promise<void>) => Promise<void>) => {
  const isBusy = useRef(false);
  return async (work) => {
    if (isBusy.current) return;
    isBusy.current = true;
    try {
      await work();
    } finally {
      isBusy.current = false;
    }
  };
};
