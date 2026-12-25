import { Checkbox } from '@tabquest/ui/checkbox';
import { cn } from '@tabquest/ui/lib/cn';
import { toggleTaskWithUndo } from '@/actions/taskActions';
import { dueTime, hasClockTime } from '@/domain/tasks';
import type { Task } from '@/storage/records';

/** Overdue tasks show their day. The others show their time, if they have one. */
const dueLabel = (due: string, isOverdue: boolean): string => {
  const date = new Date(dueTime(due));
  if (isOverdue) return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  return hasClockTime(due) ? date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';
};

interface TaskRowProps {
  task: Task;
  isOverdue: boolean;
  reveal: boolean;
}

/** A stable ref scrolls once, without stealing keyboard focus from the quick entry field. */
const revealTask = (row: HTMLLabelElement | null) => row?.scrollIntoView({ block: 'nearest' });

export const TaskRow = ({ task, isOverdue, reveal }: TaskRowProps) => (
  <label
    ref={reveal ? revealTask : undefined}
    className="flex min-h-11 items-center gap-3 rounded-sm transition-colors hover:bg-muted tall:min-h-12"
  >
    <Checkbox
      className="size-5"
      checked={task.doneAt !== null}
      onChange={() => void toggleTaskWithUndo(task)}
    />
    <span className="min-w-0 flex-1 truncate" title={task.title}>
      {task.title}
    </span>
    {task.due && (
      <span
        className={cn(
          'shrink-0 text-sm tabular-nums',
          isOverdue ? 'text-destructive' : 'text-muted-foreground',
        )}
      >
        {dueLabel(task.due, isOverdue)}
      </span>
    )}
  </label>
);
