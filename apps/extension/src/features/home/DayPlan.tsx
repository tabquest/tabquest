import { Kbd } from '@tabquest/ui/badge';
import { Button } from '@tabquest/ui/button';
import { ArrowUpRight, Plus } from 'lucide-react';
import { type RefObject, type SubmitEvent, useState } from 'react';
import { applyChange } from '@/actions/applyChange';
import { addTypedTask } from '@/actions/taskActions';
import { isThisWeek, nameDay, toLocalDate } from '@/domain/dates';
import { shownListId } from '@/domain/groups';
import { dueDays, dueTasks, openTasks, tasksDueOn } from '@/domain/tasks';
import { markFeaturesSeen } from '@/domain/tour';
import { useAppState } from '@/storage/useAppState';
import { useNow } from '@/ui/useNow';
import { useSingleSave } from '@/ui/useSingleSave';
import { INLINE_FORM } from './inlineForm';
import { NewMark } from './NewMark';
import { TaskRow } from './TaskRow';
import { WeekStrip } from './WeekStrip';

export interface DayPlanProps {
  inputRef: RefObject<HTMLInputElement | null>;
  /** Open the lists, optionally at a particular group. */
  onOpenLists: (group?: string) => void;
}

/** One day's tasks. Today also shows what is overdue, then the Inbox. */
export const DayPlan = ({ inputRef, onOpenLists }: DayPlanProps) => {
  const state = useAppState();
  const now = useNow('minute');
  const [text, setText] = useState('');
  const once = useSingleSave();
  const [addedId, setAddedId] = useState<string | null>(null);
  /** null follows today, so a page left open overnight moves on by itself. */
  const [picked, setPicked] = useState<string | null>(null);

  const today = toLocalDate(now);
  const day = picked && isThisWeek(picked, now) ? picked : today;
  const isToday = day === today;
  const { overdue, today: dueToday } = dueTasks(state, now);
  const inbox = openTasks(state)
    .filter((task) => shownListId(state, task) === null && !task.due)
    .sort((a, b) => b.createdAt - a.createdAt);
  const tasks = isToday ? [...overdue, ...dueToday, ...inbox] : tasksDueOn(state, day);
  const overdueTasks = new Set(overdue);

  const pick = (next: string) => {
    setAddedId(null);
    setPicked(next === today ? null : next);
    void applyChange(markFeaturesSeen(['week']));
  };
  const add = async () => {
    const saved = await addTypedTask(text, isToday ? {} : { due: day });
    if (saved) {
      setText('');
      setAddedId(saved.id);
    }
  };
  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    void once(add);
  };
  return (
    <section
      aria-label="Tasks"
      className="glass flex min-w-0 flex-1 flex-col rounded-xl px-5 pt-4 pb-3 sm:px-6 tall:pt-5 tall:pb-4"
    >
      <div className="mb-3 flex min-h-9 flex-wrap items-center gap-2">
        <h2 className="text-2xl font-semibold tracking-tight">{isToday ? 'Today' : nameDay(day)}</h2>
        <NewMark feature="week" />
        {overdue.length > 0 && isToday && (
          <Button variant="destructive" size="sm" className="px-2" onClick={() => onOpenLists('overdue')}>
            {overdue.length} overdue
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          className="-mr-2 ml-auto gap-1 px-2 text-muted-foreground hover:text-foreground"
          onClick={() => onOpenLists()}
        >
          All lists <ArrowUpRight size={16} />
        </Button>
      </div>
      <WeekStrip now={now} selected={day} busyDays={dueDays(state)} onSelect={pick} />
      <div className="relative mt-4 min-h-40 flex-1 border-y border-border">
        {tasks.length ? (
          <div
            key={day}
            className="absolute -inset-x-1 inset-y-0 overflow-y-auto px-1 py-1.5 [scrollbar-width:thin]"
          >
            {tasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                isOverdue={overdueTasks.has(task)}
                reveal={task.id === addedId}
              />
            ))}
          </div>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-center">
            <p className="font-medium">{isToday ? 'No tasks for today' : `No tasks for ${nameDay(day)}`}</p>
            <p className="max-w-[30ch] text-sm text-balance text-muted-foreground">
              Try “Call Mum at 5pm” to set a reminder.
            </p>
          </div>
        )}
      </div>
      <form data-tour="task" className={`${INLINE_FORM} mt-2`} onSubmit={submit}>
        <Plus aria-hidden size={20} className="shrink-0 text-muted-foreground" />
        <input
          ref={inputRef}
          aria-label="Quick task"
          aria-keyshortcuts="Q"
          title="Shortcut: Q"
          autoComplete="off"
          placeholder={isToday ? 'Add a task' : `Add to ${nameDay(day)}`}
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="h-10 min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
        />
        {text.trim() ? (
          <Button type="submit" size="sm">
            Add
          </Button>
        ) : (
          <Kbd aria-hidden>Q</Kbd>
        )}
      </form>
    </section>
  );
};
