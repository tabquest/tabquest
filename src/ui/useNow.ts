import { useEffect, useState } from 'react';

/** The current time, refreshed on the second or minute boundary. */
export const useNow = (every: 'second' | 'minute'): Date => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const interval = every === 'second' ? 1000 : 60_000;
    const untilNext = () => interval - (Date.now() % interval);
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      setNow(new Date());
      timer = setTimeout(tick, untilNext());
    };
    timer = setTimeout(tick, untilNext());
    return () => clearTimeout(timer);
  }, [every]);
  return now;
};
