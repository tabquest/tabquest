import { applyChange } from '@/actions/applyChange';
import { FOCUS_MINUTES, startFocus, stopFocus } from '@/domain/quests';
import { useAppState } from '@/storage/useAppState';
import { Button } from '@/ui/Button';
import { useNow } from '@/ui/useNow';

const formatSeconds = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export const FocusTimer = ({ questId }: { questId: string }) => {
  const { focus } = useAppState();
  const now = useNow('second').getTime();
  if (focus?.questId !== questId)
    return (
      <Button className="min-h-12" onClick={() => void applyChange(startFocus(questId))}>
        Focus {FOCUS_MINUTES} min
      </Button>
    );
  // The page's clock can lag the button by up to a second.
  const secondsLeft = Math.min(FOCUS_MINUTES * 60, Math.max(0, Math.ceil((focus.endsAt - now) / 1000)));
  return (
    <>
      <Button
        className="min-h-12"
        onClick={() => void applyChange(stopFocus())}
        title={secondsLeft ? 'Stop focus' : 'Clear'}
      >
        <span className="tabular-nums">
          {secondsLeft ? `Stop ${formatSeconds(secondsLeft)}` : 'Focus done'}
        </span>
      </Button>
      {secondsLeft > 0 && (
        <span className="text-[15px] text-soft">The toolbar icon shows ✓ when time is up.</span>
      )}
    </>
  );
};
