import { type RefObject, type SubmitEvent, useState } from 'react';
import { addTypedTask } from '@/actions/taskActions';
import { dueTasks, openTasks } from '@/domain/tasks';
import { useAppState } from '@/storage/useAppState';
import { classNames } from '@/ui/classNames';
import { useNow } from '@/ui/useNow';
import { TaskRow } from './TaskRow';

const MAX_ROWS = 4;

export interface TaskSummaryProps {
  inputRef: RefObject<HTMLInputElement | null>;
  onOpenLists: (group?: 'overdue') => void;
}

/** What needs doing now: overdue first, then today, then the Inbox. */
export const TaskSummary = ({ inputRef, onOpenLists }: TaskSummaryProps) => {
  const state = useAppState();
  const now = useNow('minute');
  const [text, setText] = useState('');

  const { overdue, today } = dueTasks(state, now);
  const open = openTasks(state);
  const inbox = open
    .filter((task) => task.listId === null && !task.due)
    .sort((a, b) => b.createdAt - a.createdAt);
  const shown = [...overdue, ...today, ...inbox].slice(0, MAX_ROWS);
  const hiddenCount = open.length - shown.length;

  const add = async (event: SubmitEvent) => {
    event.preventDefault();
    if (await addTypedTask(text)) setText('');
  };
  return (
    <section aria-label="Tasks">
      <div className="flex min-h-9 items-center justify-between border-b border-line">
        <h2 className="font-bold">Tasks</h2>
        <button
          type="button"
          onClick={() => onOpenLists(overdue.length ? 'overdue' : undefined)}
          className={classNames(
            'rounded text-[15px] font-semibold underline-offset-4 hover:underline',
            overdue.length ? 'text-warn' : 'text-soft',
          )}
        >
          {overdue.length ? `${overdue.length} overdue` : 'All lists'}
        </button>
      </div>
      {shown.map((task) => (
        <TaskRow key={task.id} task={task} isOverdue={overdue.includes(task)} />
      ))}
      {hiddenCount > 0 && (
        <button
          type="button"
          onClick={() => onOpenLists()}
          className="min-h-9 text-sm font-semibold text-soft underline underline-offset-4"
        >
          {hiddenCount} more
        </button>
      )}
      <form className="flex items-center gap-3" onSubmit={(event) => void add(event)}>
        <label htmlFor="quick-task" className="shrink-0 text-soft">
          Quick task
        </label>
        <input
          id="quick-task"
          ref={inputRef}
          title="Shortcut: Q"
          placeholder="Call mum tomorrow 5pm"
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="min-h-9 w-full border-b-2 border-line bg-transparent placeholder:text-soft"
        />
      </form>
    </section>
  );
};
