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
    <div>
      <time className="flex items-baseline text-6xl leading-none font-bold tabular-nums tall:text-7xl">
        <span className="text-accent">{use12Hour ? Number(hour) : hour}</span>
        <span>:{minute}</span>
        {second && <span className="text-[0.5em] text-soft">:{second}</span>}
        {use12Hour && (
          <span className="ml-2 text-xl font-semibold text-soft">{now.getHours() < 12 ? 'am' : 'pm'}</span>
        )}
      </time>
      <p className="mt-1.5 text-lg font-semibold text-soft">
        {now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}
      </p>
    </div>
  );
};
