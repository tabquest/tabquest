import { Button } from '@tabquest/ui/button';
import { Plus } from 'lucide-react';
import { bringToFront } from '@/actions/questActions';
import { activeQuests, makeCurrent, nextStep, waitingQuests } from '@/domain/quests';
import { useAppState } from '@/storage/useAppState';

export interface OtherQuestsProps {
  onOpenQuests: () => void;
  onNewQuest: () => void;
}

/** The foot of the quest card: the quests that are not on it. Pick one and it takes the card's place. */
export const OtherQuests = ({ onOpenQuests, onNewQuest }: OtherQuestsProps) => {
  const state = useAppState();
  const others = activeQuests(state).slice(1);
  const waiting = waitingQuests(state).length;
  return (
    <section
      aria-label="Other quests"
      data-tour="quests"
      // Hill-coloured, so the mountain above stands on it. One pixel up hides the seam.
      className="relative -mt-px flex items-center gap-1 rounded-b-[inherit] bg-(--hill) px-3 pb-3 in-data-list-open:bg-transparent tall:px-4"
    >
      {others.map((quest) => (
        <button
          key={quest.id}
          type="button"
          title="Make this the current quest"
          onClick={() => void bringToFront(makeCurrent(quest.id))}
          className="press min-w-0 rounded-md px-3 py-1.5 text-left hover:bg-muted"
        >
          <span className="block truncate text-[0.9375rem] font-medium">{quest.title}</span>
          <span className="block truncate text-sm text-muted-foreground">
            {nextStep(quest)?.text ?? 'Choose a next step'}
          </span>
        </button>
      ))}
      <span className="ml-auto flex">
        {waiting > 0 && (
          <Button variant="ghost" size="sm" onClick={onOpenQuests}>
            {waiting} waiting
          </Button>
        )}
        <Button variant="ghost" size="sm" onClick={onNewQuest}>
          <Plus size={17} /> New quest
        </Button>
      </span>
    </section>
  );
};
