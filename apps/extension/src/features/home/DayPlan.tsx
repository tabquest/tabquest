import { Button } from '@tabquest/ui/button';
import { Plus } from 'lucide-react';
import { type RefObject, type SubmitEvent, useState } from 'react';
import { applyChange } from '@/actions/applyChange';
import { addTypedTask } from '@/actions/taskActions';
import { isThisWeek, nameDay, toLocalDate } from '@/domain/dates';
import { dueDays, dueTasks, openTasks, tasksDueOn } from '@/domain/tasks';
import { markFeaturesSeen } from '@/domain/tour';
import { useAppState } from '@/storage/useAppState';
import { useNow } from '@/ui/useNow';
import { INLINE_FORM } from './inlineForm';
import { NewMark } from './NewMark';
import { TaskRow } from './TaskRow';
import { WeekStrip } from './WeekStrip';

const MAX_ROWS = 4;

export interface DayPlanProps {
  inputRef: RefObject<HTMLInputElement | null>;
  /** `group` is `overdue` or a day, YYYY-MM-DD. */
  onOpenLists: (group?: string) => void;
}

/** One day's tasks. Today also shows what is overdue, then the Inbox. */
export const DayPlan = ({ inputRef, onOpenLists }: DayPlanProps) => {
  const state = useAppState();
  const now = useNow('minute');
  const [text, setText] = useState('');
  /** null follows today, so a page left open overnight moves on by itself. */
  const [picked, setPicked] = useState<string | null>(null);

  const today = toLocalDate(now);
  const day = picked && isThisWeek(picked, now) ? picked : today;
  const isToday = day === today;
  const { overdue, today: dueToday } = dueTasks(state, now);
  const open = openTasks(state);
  const inbox = open
    .filter((task) => task.listId === null && !task.due)
    .sort((a, b) => b.createdAt - a.createdAt);
  const tasks = isToday ? [...overdue, ...dueToday, ...inbox] : tasksDueOn(state, day);
  const shown = tasks.slice(0, MAX_ROWS);
  const hiddenCount = (isToday ? open.length : tasks.length) - shown.length;

  const pick = (next: string) => {
    setPicked(next === today ? null : next);
    void applyChange(markFeaturesSeen(['week']));
  };
  const add = async (event: SubmitEvent) => {
    event.preventDefault();
    if (await addTypedTask(text, isToday ? {} : { due: day })) setText('');
  };
  return (
    <section aria-label="Tasks" className="glass flex animate-rise flex-col rounded-2xl p-6 tall:p-7">
      <div className="-mt-1.5 mb-2 flex min-h-9 items-center gap-3">
        <h2 className="text-xl font-semibold tracking-tight">{isToday ? 'Today' : nameDay(day)}</h2>
        <NewMark feature="week" />
        <Button
          variant={overdue.length ? 'destructive' : 'ghost'}
          size="sm"
          className="-mr-3.5 ml-auto"
          onClick={() => onOpenLists(overdue.length ? 'overdue' : undefined)}
        >
          {overdue.length ? `${overdue.length} overdue` : 'All lists'}
        </Button>
      </div>
      <WeekStrip now={now} selected={day} busyDays={dueDays(state)} onSelect={pick} />
      <div className="mt-2">
        {shown.map((task) => (
          <TaskRow key={task.id} task={task} isOverdue={overdue.includes(task)} />
        ))}
        <form data-tour="task" className={INLINE_FORM} onSubmit={(event) => void add(event)}>
          <Plus aria-hidden size={22} className="shrink-0 text-muted-foreground" />
          <input
            ref={inputRef}
            aria-label="Quick task"
            title="Shortcut: Q"
            autoComplete="off"
            placeholder={isToday ? 'Call mum tomorrow 5pm' : `Add to ${nameDay(day)}`}
            value={text}
            onChange={(event) => setText(event.target.value)}
            className="h-10 min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
          />
          {hiddenCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="-mr-3.5"
              onClick={() => onOpenLists(isToday ? undefined : day)}
            >
              {hiddenCount} more
            </Button>
          )}
        </form>
      </div>
    </section>
  );
};
