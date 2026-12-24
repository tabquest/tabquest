import { useEffect, useState } from 'react';

/** The current time, refreshed on the second or minute boundary. */
export const useNow = (every: 'second' | 'minute'): Date => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const step = every === 'second' ? 1000 : 60_000;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      setNow(new Date());
      timer = setTimeout(tick, step - (Date.now() % step));
    };
    timer = setTimeout(tick, step - (Date.now() % step));
    return () => clearTimeout(timer);
  }, [every]);
  return now;
};
