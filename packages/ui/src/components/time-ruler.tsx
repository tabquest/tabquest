import { cn } from '../lib/cn';

export interface TimeRulerProps {
  label: string;
  /** From 0 to 100. */
  percent: number;
  /** One line per hour, week or whatever the ruler measures. */
  ticks: number;
  /** What a tick stands for, shown when pointed at. */
  describeTick: (index: number) => string;
  className?: string;
}

/** Time drawn as a ruler: what is gone is solid, what is left is faint, now stands tallest. */
export const TimeRuler = ({ label, percent, ticks, describeTick, className }: TimeRulerProps) => {
  const now = Math.min(ticks - 1, Math.floor((percent / 100) * ticks));
  return (
    <div
      data-slot="time-ruler"
      role="img"
      aria-label={`${label}: ${percent}%`}
      className={cn('flex items-end gap-4', className)}
    >
      <p className="shrink-0 text-sm leading-none">
        <span className="text-muted-foreground">{label}</span>{' '}
        <span className="font-semibold tabular-nums">{percent}%</span>
      </p>
      <div className="flex h-6 min-w-0 flex-1 items-end">
        {Array.from({ length: ticks }, (_, index) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: the ticks of a ruler never move.
            key={index}
            title={describeTick(index)}
            className="group flex h-full flex-1 items-end justify-center"
          >
            <span
              style={{ animationDelay: `${index * 6}ms` }}
              className={cn(
                'w-[1.5px] origin-bottom animate-in rounded-full transition-[height] duration-300 ease-spring fade-in-0 slide-in-from-bottom-2 group-hover:h-6',
                index < now && 'h-3 bg-foreground/65',
                index === now && 'h-6 w-[2.5px] bg-brand',
                index > now && 'h-3 bg-foreground/25',
              )}
            />
          </span>
        ))}
      </div>
    </div>
  );
};
