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
      className={cn('flex items-center gap-3', className)}
    >
      <span className="shrink-0 text-sm font-medium text-muted-foreground">{label}</span>
      <div className="flex h-5 min-w-0 flex-1 items-center">
        {Array.from({ length: ticks }, (_, index) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: the ticks of a ruler never move.
            key={index}
            title={describeTick(index)}
            className="group flex h-full flex-1 items-center justify-center"
          >
            <span
              className={cn(
                'h-2 w-0.5 rounded-full transition-[height] duration-150 group-hover:h-5',
                index % 4 === 0 && 'h-3',
                index < now && 'bg-foreground/65',
                index === now && 'h-5 w-[3px] bg-brand',
                index > now && 'bg-foreground/20',
              )}
            />
          </span>
        ))}
      </div>
      <span className="text-sm font-semibold tabular-nums">{percent}%</span>
    </div>
  );
};
