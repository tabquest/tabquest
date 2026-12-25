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

export const TaskRow = ({ task, isOverdue }: { task: Task; isOverdue: boolean }) => (
  <label className="flex min-h-10 animate-rise items-center gap-3">
    <Checkbox checked={task.doneAt !== null} onChange={() => void toggleTaskWithUndo(task)} />
    <span className="min-w-0 flex-1 truncate" title={task.title}>
      {task.title}
    </span>
    {task.due && (
      <span
        className={cn('shrink-0 text-[0.9375rem]', isOverdue ? 'text-destructive' : 'text-muted-foreground')}
      >
        {dueLabel(task.due, isOverdue)}
      </span>
    )}
  </label>
);
