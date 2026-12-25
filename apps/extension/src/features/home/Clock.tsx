import { useAppState } from '@/storage/useAppState';
import { useNow } from '@/ui/useNow';

export const Clock = () => {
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
    <div className="flex items-center gap-4">
      <time className="text-5xl whitespace-nowrap leading-none font-medium tracking-[-0.045em] tabular-nums tall:text-6xl">
        {use12Hour ? Number(hour) : hour}:{minute}
        {second && <span className="text-[0.5em] tracking-normal text-muted-foreground"> {second}</span>}
        {use12Hour && (
          <span className="ml-1.5 text-lg tracking-normal text-muted-foreground">
            {now.getHours() < 12 ? 'am' : 'pm'}
          </span>
        )}
      </time>
      <p className="text-[1.0625rem] leading-snug whitespace-nowrap">
        <span className="block font-medium">{now.toLocaleDateString([], { weekday: 'long' })}</span>
        <span className="block text-muted-foreground">
          {now.toLocaleDateString([], { month: 'long', day: 'numeric' })}
        </span>
      </p>
    </div>
  );
};
