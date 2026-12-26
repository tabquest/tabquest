import { useState } from 'react';
import { bringToFront } from '@/actions/questActions';
import { startOfWeek } from '@/domain/dates';
import { activeQuests, currentQuest, finishedQuests, makeCurrent, waitingQuests } from '@/domain/quests';
import { QuestEditor } from '@/features/quests/QuestEditor';
import type { Quest } from '@/storage/records';
import { useAppState } from '@/storage/useAppState';
import { EmptyState } from '@/ui/EmptyState';
import { QuestItem } from './QuestItem';

export const QuestsTab = ({ onLeave }: { onLeave: () => void }) => {
  const state = useAppState();
  const [editingId, setEditingId] = useState<string | null>(null);
  const weekStart = startOfWeek();
  const finished = finishedQuests(state);
  const isThisWeek = (quest: Quest) => (quest.doneAt ?? 0) >= weekStart;
  const sections = [
    { name: 'Active', quests: activeQuests(state) },
    { name: 'Waiting', quests: waitingQuests(state) },
    { name: 'Finished this week', quests: finished.filter(isThisWeek) },
    { name: 'Finished earlier', quests: finished.filter((quest) => !isThisWeek(quest)) },
  ].filter(({ quests }) => quests.length > 0);

  if (!sections.length) return <EmptyState>No quests yet. Start one from the new tab page.</EmptyState>;

  const currentId = currentQuest(state)?.id;
  const editing = editingId ? state.quest[editingId] : undefined;
  const open = async (quest: Quest) => {
    if (await bringToFront(makeCurrent(quest.id))) onLeave();
  };
  return (
    <>
      {sections.map(({ name, quests }) => (
        <section key={name} className="mb-6">
          <h3 className="mb-1 font-semibold">
            {name} <span className="font-normal text-muted-foreground">{quests.length}</span>
          </h3>
          <ul>
            {quests.map((quest) => (
              <QuestItem
                key={quest.id}
                quest={quest}
                isCurrent={quest.id === currentId}
                onMakeCurrent={() => void open(quest)}
                onEdit={() => setEditingId(quest.id)}
              />
            ))}
          </ul>
        </section>
      ))}
      {editing && <QuestEditor quest={editing} onClose={() => setEditingId(null)} />}
    </>
  );
};
