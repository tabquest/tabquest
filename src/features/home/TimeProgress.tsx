import { startOfDay } from '@/domain/dates';
import { useNow } from '@/ui/useNow';

const percentBetween = (start: number, end: number, now: Date) =>
  Math.round(((now.getTime() - start) / (end - start)) * 100);

const startOfYear = (year: number) => new Date(year, 0, 1).getTime();

const ProgressBar = ({ name, percent }: { name: string; percent: number }) => (
  <div className="w-28 text-sm font-semibold">
    <div className="flex justify-between">
      <span>{name}</span>
      <span>{percent}%</span>
    </div>
    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line">
      <div className="h-full bg-accent" style={{ width: `${percent}%` }} />
    </div>
  </div>
);

/** How much of the year and of today is over. */
export const TimeProgress = () => {
  const now = useNow('minute');
  const year = now.getFullYear();
  return (
    <div className="flex gap-5">
      <ProgressBar name="Year" percent={percentBetween(startOfYear(year), startOfYear(year + 1), now)} />
      <ProgressBar name="Day" percent={percentBetween(startOfDay(now), startOfDay(now, 1), now)} />
    </div>
  );
};
