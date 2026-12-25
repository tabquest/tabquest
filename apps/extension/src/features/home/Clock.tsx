import { cn } from '@tabquest/ui/lib/cn';
import { useAppState } from '@/storage/useAppState';
import { useNow } from '@/ui/useNow';

/** Beside the search box, or large in the middle of the page. */
export const Clock = ({ isCentred = false }: { isCentred?: boolean }) => {
  const { use12Hour, showSeconds } = useAppState().settings;
  const now = useNow(showSeconds ? 'second' : 'minute');
  const [hour, minute, second] = now
    .toLocaleTimeString('en-GB', {
      hour: 'numeric',
      minute: '2-digit',
      second: showSeconds ? '2-digit' : undefined,
      hourCycle: use12Hour ? 'h12' : 'h23',
    })
    .replace(/ ?[ap]m/i, '')
    .split(':');
  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-x-4 gap-y-1',
        isCentred && 'justify-center [@media(min-height:900px)]:flex-col',
      )}
    >
      <time
        className={cn(
          'leading-none font-medium tracking-[-0.035em] whitespace-nowrap',
          isCentred ? 'text-6xl [@media(min-height:900px)]:text-[5.25rem]' : 'text-[2rem] sm:text-[2.5rem]',
          showSeconds && 'tabular-nums',
        )}
      >
        {use12Hour ? Number(hour) : hour}:{minute}
        {second && <span className="text-[0.5em] tracking-normal text-muted-foreground"> {second}</span>}
        {use12Hour && (
          <span className="ml-1.5 text-lg tracking-normal text-muted-foreground">
            {now.getHours() < 12 ? 'am' : 'pm'}
          </span>
        )}
      </time>
      <p
        className={cn(
          'flex text-sm leading-snug whitespace-nowrap sm:text-[0.9375rem]',
          isCentred
            ? 'flex-col [@media(min-height:900px)]:flex-row [@media(min-height:900px)]:gap-2'
            : 'flex-wrap gap-x-1.5 sm:flex-col',
        )}
      >
        <span className="font-medium">{now.toLocaleDateString([], { weekday: 'long' })}</span>
        <span className="text-muted-foreground">
          {now.toLocaleDateString([], { month: 'long', day: 'numeric' })}
        </span>
      </p>
    </div>
  );
};
