import { Button, IconButton } from '@tabquest/ui/button';
import { Pencil } from 'lucide-react';
import { nextStep } from '@/domain/quests';
import type { Quest } from '@/storage/records';

const describeProgress = (quest: Quest): string => {
  if (quest.status !== 'done') return `Next: ${nextStep(quest)?.text ?? 'choose a step'}`;
  const day = new Date(quest.doneAt ?? 0).toLocaleDateString([], {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
  return `Finished ${day}`;
};

const describeTabs = ({ tabs }: Quest): string =>
  tabs.length ? `, ${tabs.length} ${tabs.length === 1 ? 'tab' : 'tabs'}` : '';

export interface QuestItemProps {
  quest: Quest;
  isCurrent: boolean;
  onMakeCurrent: () => void;
  onEdit: () => void;
}

export const QuestItem = ({ quest, isCurrent, onMakeCurrent, onEdit }: QuestItemProps) => (
  <li className="-mx-3 flex min-h-14 items-center gap-3 rounded-lg px-3 hover:bg-muted">
    <div className="min-w-0 flex-1">
      <p className="truncate font-semibold">{quest.title}</p>
      <p className="truncate text-sm text-muted-foreground">
        {describeProgress(quest) + describeTabs(quest)}
      </p>
    </div>
    {isCurrent ? (
      <span className="px-4 text-muted-foreground">Current</span>
    ) : (
      <Button onClick={onMakeCurrent}>{quest.status === 'done' ? 'Reopen' : 'Make current'}</Button>
    )}
    <IconButton className="tip-end" label={`Edit ${quest.title}`} onClick={onEdit}>
      <Pencil size={16} />
    </IconButton>
  </li>
);
