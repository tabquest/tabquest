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
      <p className="shrink-0 leading-none">
        <span className="block text-[0.9375rem] text-muted-foreground">{label}</span>
        <span className="mt-1.5 -mb-0.5 block text-2xl font-medium tracking-tight tabular-nums">
          {percent}%
        </span>
      </p>
      <div className="flex h-10 min-w-0 flex-1 items-end">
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
                'w-[2px] origin-bottom animate-in rounded-full transition-[height] duration-300 ease-spring fade-in-0 slide-in-from-bottom-2 group-hover:h-8',
                index < now && 'h-4 bg-foreground',
                index === now && 'h-8 w-[3px] bg-brand',
                index > now && 'h-4 bg-foreground/30',
              )}
            />
          </span>
        ))}
      </div>
    </div>
  );
};
