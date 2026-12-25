import { bringToFront } from '@/actions/questActions';
import { startOfWeek } from '@/domain/dates';
import { activeQuests, finishedQuests, makeCurrent, nextStep, waitingQuests } from '@/domain/quests';
import { useAppState } from '@/storage/useAppState';

export interface OtherQuestsProps {
  onOpenQuests: () => void;
  onNewQuest: () => void;
}

export const OtherQuests = ({ onOpenQuests, onNewQuest }: OtherQuestsProps) => {
  const state = useAppState();
  const others = activeQuests(state).slice(1);
  const waiting = waitingQuests(state).length;
  const weekStart = startOfWeek();
  const finished = finishedQuests(state).filter((quest) => (quest.doneAt ?? 0) >= weekStart).length;
  const summary = [waiting && `${waiting} waiting`, finished && `${finished} finished this week`]
    .filter(Boolean)
    .join(', ');
  return (
    <section aria-label="Other quests">
      <div className="flex min-h-9 items-center justify-between border-b border-line">
        <h2 className="font-bold">Other quests</h2>
        <button
          type="button"
          onClick={onNewQuest}
          className="flex items-center gap-1 rounded text-[15px] font-semibold text-soft hover:text-ink"
        >
          New quest
        </button>
      </div>
      {others.map((quest) => (
        <button
          key={quest.id}
          type="button"
          title="Make this the current quest"
          onClick={() => void bringToFront(makeCurrent(quest.id))}
          className="group block w-full rounded py-2 text-left"
        >
          <span className="block truncate font-semibold underline-offset-4 group-hover:underline">
            {quest.title}
          </span>
          <span className="block truncate text-[15px] text-soft">
            {nextStep(quest)?.text ?? 'Choose a next step'}
          </span>
        </button>
      ))}
      {!others.length && (
        <p className="py-2 text-[15px] text-soft">Nothing else open. You can keep three going at once.</p>
      )}
      {summary && (
        <button
          type="button"
          onClick={onOpenQuests}
          className="rounded py-1 text-left text-[15px] font-semibold text-soft underline-offset-4 hover:underline"
        >
          {summary}
        </button>
      )}
    </section>
  );
};
