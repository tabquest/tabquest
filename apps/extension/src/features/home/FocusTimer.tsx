import { Button } from '@tabquest/ui/button';
import { Timer } from 'lucide-react';
import { applyChange } from '@/actions/applyChange';
import { FOCUS_MINUTES, startFocus, stopFocus } from '@/domain/quests';
import { useAppState } from '@/storage/useAppState';
import { useNow } from '@/ui/useNow';

const formatSeconds = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export const FocusTimer = ({ questId }: { questId: string }) => {
  const { focus } = useAppState();
  const now = useNow('second').getTime();
  if (focus?.questId !== questId)
    return (
      <Button
        data-tour="timer"
        variant="ghost"
        className="px-3 text-muted-foreground hover:text-foreground"
        onClick={() => void applyChange(startFocus(questId))}
      >
        <Timer size={18} /> Focus {FOCUS_MINUTES} min
      </Button>
    );
  // The page's clock can lag the button by up to a second.
  const secondsLeft = Math.min(FOCUS_MINUTES * 60, Math.max(0, Math.ceil((focus.endsAt - now) / 1000)));
  return (
    <Button
      data-tour="timer"
      className="px-3"
      onClick={() => void applyChange(stopFocus())}
      title={secondsLeft ? 'Stop focus. The toolbar icon shows ✓ when time is up.' : 'Clear'}
    >
      <Timer size={18} />
      <span className="tabular-nums">
        {secondsLeft ? `Stop ${formatSeconds(secondsLeft)}` : 'Focus done'}
      </span>
    </Button>
  );
};
