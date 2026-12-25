import { Button } from '@tabquest/ui/button';
import { Plus } from 'lucide-react';
import { bringToFront } from '@/actions/questActions';
import { activeQuests, makeCurrent, nextStep, waitingQuests } from '@/domain/quests';
import { useAppState } from '@/storage/useAppState';

export interface OtherQuestsProps {
  onOpenQuests: () => void;
  onNewQuest: () => void;
}

/** The quests that are not on the card. Pick one and it takes the card's place. */
export const OtherQuests = ({ onOpenQuests, onNewQuest }: OtherQuestsProps) => {
  const state = useAppState();
  const others = activeQuests(state).slice(1);
  const waiting = waitingQuests(state).length;
  return (
    <section aria-label="Other quests" className="flex items-start gap-2 pr-1 pl-6 tall:pr-3 tall:pl-8">
      <div className="grid min-w-0 flex-1 grid-cols-2 gap-x-6">
        {others.map((quest) => (
          <button
            key={quest.id}
            type="button"
            title="Make this the current quest"
            onClick={() => void bringToFront(makeCurrent(quest.id))}
            className="press group min-w-0 py-1 text-left"
          >
            <span className="block truncate font-medium decoration-1 underline-offset-4 group-hover:underline">
              {quest.title}
            </span>
            <span className="block truncate text-[0.9375rem] text-muted-foreground">
              {nextStep(quest)?.text ?? 'Choose a next step'}
            </span>
          </button>
        ))}
      </div>
      {waiting > 0 && (
        <Button variant="ghost" onClick={onOpenQuests}>
          {waiting} waiting
        </Button>
      )}
      <Button variant="ghost" onClick={onNewQuest}>
        <Plus size={18} /> New quest
      </Button>
    </section>
  );
};
