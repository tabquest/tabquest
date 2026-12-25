import { Pencil } from 'lucide-react';
import { useState } from 'react';
import { useDb } from '../../storage';
import type { Quest } from '../../storage/schema';
import { Button, Empty, IconButton } from '../../ui/kit';
import { bringToFront } from '../home/actions';
import { QuestEditor } from '../quests/QuestEditor';
import { activeQuests, finishedQuests, makeCurrent, nextStep, waitingQuests, weekStart } from '../quests/model';

export const Quests = ({ onLeave }: { onLeave: () => void }) => {
  const s = useDb();
  const [editing, setEditing] = useState<string | null>(null);
  const done = finishedQuests(s);
  const week = done.filter((q) => (q.doneAt ?? 0) >= weekStart());
  const earlier = done.filter((q) => !week.includes(q));
  const current = activeQuests(s)[0]?.id;
  const row = (q: Quest) => (
    <li key={q.id} className="flex min-h-14 items-center gap-3 rounded-lg px-3 hover:bg-well">
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{q.title}</p>
        <p className="truncate text-sm text-soft">
          {q.status === 'done' ? `Finished ${new Date(q.doneAt ?? 0).toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })}` : `Next: ${nextStep(q)?.text ?? 'choose a step'}`}
          {q.tabs.length > 0 && `, ${q.tabs.length} ${q.tabs.length === 1 ? 'tab' : 'tabs'}`}
        </p>
      </div>
      {q.id === current ? (
        <span className="px-4 text-soft">Current</span>
      ) : (
      <Button onClick={() => void bringToFront(makeCurrent(q.id)).then((ok) => ok && onLeave())}>{q.status === 'done' ? 'Reopen' : 'Make current'}</Button>
      )}
      <IconButton label={`Edit ${q.title}`} onClick={() => setEditing(q.id)}>
        <Pencil size={16} />
      </IconButton>
    </li>
  );
  const groups: [string, Quest[]][] = [
    ['Active', activeQuests(s)],
    ['Waiting', waitingQuests(s)],
    ['Finished this week', week],
    ['Finished earlier', earlier],
  ];
  if (groups.every(([, qs]) => !qs.length)) return <Empty>No quests yet. Start one from the new tab page.</Empty>;
  const edited = editing && s.quest[editing];
  return (
    <>
      {groups.map(
        ([name, qs]) =>
          qs.length > 0 && (
            <section key={name} className="mb-6">
              <h3 className="mb-1 px-3 font-extrabold">
                {name} <span className="font-normal text-soft">{qs.length}</span>
              </h3>
              <ul>{qs.map(row)}</ul>
            </section>
          ),
      )}
      {edited && <QuestEditor quest={edited} onClose={() => setEditing(null)} />}
    </>
  );
};
