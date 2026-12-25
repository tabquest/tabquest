import { cn } from '@tabquest/ui/lib/cn';
import { startOfWeek, toLocalDate } from '@/domain/dates';

const DAYS = [0, 1, 2, 3, 4, 5, 6];

const dayOf = (now: Date, offset: number): Date => {
  const monday = new Date(startOfWeek(now));
  return new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + offset);
};

export interface WeekStripProps {
  now: Date;
  /** YYYY-MM-DD */
  selected: string;
  /** Days that have something due, as YYYY-MM-DD. */
  busyDays: Set<string>;
  onSelect: (day: string) => void;
}

/** This week, one day at a time. A dot means something is due. */
export const WeekStrip = ({ now, selected, busyDays, onSelect }: WeekStripProps) => {
  const today = toLocalDate(now);
  const position = DAYS.findIndex((offset) => toLocalDate(dayOf(now, offset)) === selected);
  return (
    <fieldset data-tour="week" className="relative grid grid-cols-7">
      <legend className="sr-only">This week</legend>
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 w-1/7 px-1 transition-transform duration-400 ease-spring"
        style={{ transform: `translateX(${position * 100}%)` }}
      >
        <span className="block size-full rounded-lg bg-secondary" />
      </span>
      {DAYS.map((offset) => {
        const date = dayOf(now, offset);
        const day = toLocalDate(date);
        return (
          <button
            key={offset}
            type="button"
            aria-pressed={day === selected}
            aria-label={date.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}
            onClick={() => onSelect(day)}
            className="press relative grid justify-items-center rounded-lg py-2"
          >
            <span className="text-sm text-muted-foreground">
              {date.toLocaleDateString([], { weekday: 'narrow' })}
            </span>
            <span
              className={cn('font-medium tabular-nums', day === today && day !== selected && 'text-brand')}
            >
              {date.getDate()}
            </span>
            <span className={cn('mt-0.5 size-1 rounded-full', busyDays.has(day) && 'bg-foreground')} />
          </button>
        );
      })}
    </fieldset>
  );
};
