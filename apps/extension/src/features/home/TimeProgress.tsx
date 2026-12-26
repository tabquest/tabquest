import { TimeRuler } from '@tabquest/ui/time-ruler';
import { startOfDay } from '@/domain/dates';
import { useNow } from '@/ui/useNow';

const HOURS = 24;
const WEEKS = 52;

const percentBetween = (start: number, end: number, now: Date) =>
  Math.floor(((now.getTime() - start) / (end - start)) * 100);

const startOfYear = (year: number) => new Date(year, 0, 1).getTime();

const nameHour = (hour: number) =>
  new Date(2000, 0, 1, 0, hour * 60).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

/** The two bars TabQuest has always had, drawn as rulers. */
export const TimeProgress = () => {
  const now = useNow('minute');
  const year = now.getFullYear();
  return (
    <>
      <TimeRuler
        className="on-sky"
        label="Day in progress"
        percent={percentBetween(startOfDay(now), startOfDay(now, 1), now)}
        ticks={HOURS * 2}
        describeTick={(index) => nameHour(index / 2)}
      />
      <TimeRuler
        className="on-sky"
        label="Year in progress"
        percent={percentBetween(startOfYear(year), startOfYear(year + 1), now)}
        ticks={WEEKS}
        describeTick={(index) => `Week ${index + 1}`}
      />
    </>
  );
};
