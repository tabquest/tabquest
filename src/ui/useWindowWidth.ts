import { useSyncExternalStore } from 'react';

const subscribe = (listener: () => void) => {
  addEventListener('resize', listener);
  return () => removeEventListener('resize', listener);
};

export const useWindowWidth = (): number => useSyncExternalStore(subscribe, () => innerWidth);
