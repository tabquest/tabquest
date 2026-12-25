import { toggleTaskWithUndo } from '@/actions/taskActions';
import { dueTime, hasClockTime } from '@/domain/tasks';
import type { Task } from '@/storage/records';
import { classNames } from '@/ui/classNames';

/** Overdue tasks show their day. Today's tasks show their time, if they have one. */
const dueLabel = (due: string, isOverdue: boolean): string => {
  const date = new Date(dueTime(due));
  if (isOverdue) return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  return hasClockTime(due) ? date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';
};

export const TaskRow = ({ task, isOverdue }: { task: Task; isOverdue: boolean }) => (
  <label className="flex min-h-9 cursor-pointer items-center gap-3">
    <input
      type="checkbox"
      className="tick"
      checked={task.doneAt !== null}
      onChange={() => void toggleTaskWithUndo(task)}
    />
    <span
      className={classNames('min-w-0 flex-1 truncate', task.doneAt !== null && 'text-soft line-through')}
      title={task.title}
    >
      {task.title}
    </span>
    {task.due && (
      <span className={classNames('shrink-0 text-sm', isOverdue ? 'font-semibold text-warn' : 'text-soft')}>
        {dueLabel(task.due, isOverdue)}
      </span>
    )}
  </label>
);
