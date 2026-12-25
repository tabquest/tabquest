import { BellRing } from 'lucide-react';
import { useState } from 'react';
import { useDb } from '../../storage';
import type { Task } from '../../storage/schema';
import { Button } from '../../ui/kit';
import { act } from '../../ui/toast';
import { useNow } from '../../ui/useNow';
import { dueGroups, dueTime, editTask, hasClock, localStamp, openTasks, ringing } from '../library/tasks';
import { bringToFront, complete, quickTask } from './actions';
import { finishedQuests, makeCurrent, nextStep, waitingQuests, weekStart, activeQuests } from '../quests/model';

const dueLabel = (due: string, overdue: boolean) => {
  const d = new Date(dueTime(due));
  const time = hasClock(due) ? d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';
  return overdue ? d.toLocaleDateString([], { month: 'short', day: 'numeric' }) : time;
};

export const TaskRow = ({ task, overdue = false }: { task: Task; overdue?: boolean }) => (
  <label className="flex min-h-9 cursor-pointer items-center gap-3">
    <input type="checkbox" className="tick" checked={task.doneAt !== null} onChange={() => void complete(task)} />
    <span className={`min-w-0 flex-1 truncate ${task.doneAt ? 'text-soft line-through' : ''}`} title={task.title}>
      {task.title}
    </span>
    {task.due && <span className={`shrink-0 text-sm ${overdue ? 'font-semibold text-warn' : 'text-soft'}`}>{dueLabel(task.due, overdue)}</span>}
  </label>
);

const SHOWN = 4;

export const Today = ({ onOpenLists, inputRef }: { onOpenLists: (group?: 'overdue') => void; inputRef: React.RefObject<HTMLInputElement | null> }) => {
  const s = useDb();
  const now = useNow('minute');
  const [text, setText] = useState('');
  const { overdue, today } = dueGroups(s, now);
  const dated = new Set([...overdue, ...today].map((t) => t.id));
  const inbox = openTasks(s)
    .filter((t) => t.listId === null && !t.due && !dated.has(t.id))
    .sort((a, b) => b.createdAt - a.createdAt);
  const rows = [
    ...overdue.map((t) => ({ t, late: true })),
    ...today.map((t) => ({ t, late: false })),
    ...inbox.map((t) => ({ t, late: false })),
  ];
  const hidden = openTasks(s).length - Math.min(rows.length, SHOWN);
  return (
    <section aria-label="Tasks">
      <div className="flex min-h-9 items-center justify-between border-b border-line">
        <h2 className="font-bold">Tasks</h2>
        <button type="button" onClick={() => onOpenLists(overdue.length ? 'overdue' : undefined)} className={`rounded text-[15px] font-semibold underline-offset-4 hover:underline ${overdue.length ? 'text-warn' : 'text-soft'}`}>
          {overdue.length ? `${overdue.length} overdue` : 'All lists'}
        </button>
      </div>
      {rows.slice(0, SHOWN).map(({ t, late }) => (
        <TaskRow key={t.id} task={t} overdue={late} />
      ))}
      {hidden > 0 && (
        <button type="button" onClick={() => onOpenLists()} className="min-h-9 text-sm font-semibold text-soft underline underline-offset-4">
          {hidden} more
        </button>
      )}
      <form
        className="flex items-center gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void quickTask(text).then((ok) => ok && setText(''));
        }}
      >
        <label htmlFor="quick-task" className="shrink-0 text-soft">
          Quick task
        </label>
        <input
          id="quick-task"
          ref={inputRef}
          title="Shortcut: Q"
          placeholder="Call mum tomorrow 5pm"
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="min-h-9 w-full border-b-2 border-line bg-transparent placeholder:text-soft"
        />
      </form>
    </section>
  );
};

/** Reminders that are due. Stays until answered, unlike a toast. */
export const Reminders = () => {
  const s = useDb();
  const now = useNow('minute').getTime();
  const due = ringing(s, now);
  if (!due.length) return null;
  return (
    <section role="alert" className="grid gap-2 rounded-xl bg-card px-5 py-3 ring-2 ring-accent">
      {due.map((t) => (
        <div key={t.id} className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <BellRing size={20} className="shrink-0 text-warn" />
          <span className="min-w-0 flex-1 font-bold break-words">{t.title}</span>
          <div className="flex gap-1">
            <Button look="quiet" onClick={() => void complete(t)}>
              Done
            </Button>
            <Button look="quiet" onClick={() => void act(editTask(t.id, { due: localStamp(Date.now() + 3_600_000) }), 'Reminding you in an hour')}>
              In an hour
            </Button>
            <Button look="quiet" onClick={() => void act(editTask(t.id, { reminded: true }))}>
              Dismiss
            </Button>
          </div>
        </div>
      ))}
    </section>
  );
};

export const OtherQuests = ({ onOpenQuests, onNew }: { onOpenQuests: () => void; onNew: () => void }) => {
  const s = useDb();
  const others = activeQuests(s).slice(1);
  const waiting = waitingQuests(s).length;
  const week = finishedQuests(s).filter((q) => (q.doneAt ?? 0) >= weekStart()).length;
  return (
    <section aria-label="Other quests">
      <div className="flex min-h-9 items-center justify-between border-b border-line">
        <h2 className="font-bold">Other quests</h2>
        <button type="button" onClick={onNew} className="flex items-center gap-1 rounded text-[15px] font-semibold text-soft hover:text-ink">
          New quest
        </button>
      </div>
      {others.map((q) => (
        <button key={q.id} type="button" title="Make this the current quest" onClick={() => void bringToFront(makeCurrent(q.id))} className="group block w-full rounded py-2 text-left">
          <span className="block truncate font-semibold underline-offset-4 group-hover:underline">{q.title}</span>
          <span className="block truncate text-[15px] text-soft">{nextStep(q)?.text ?? 'Choose a next step'}</span>
        </button>
      ))}
      {!others.length && <p className="py-2 text-[15px] text-soft">Nothing else open. You can keep three going at once.</p>}
      {(waiting > 0 || week > 0) && (
        <button type="button" onClick={onOpenQuests} className="rounded py-1 text-left text-[15px] font-semibold text-soft underline-offset-4 hover:underline">
          {[waiting && `${waiting} waiting`, week && `${week} finished this week`].filter(Boolean).join(', ')}
        </button>
      )}
    </section>
  );
};
