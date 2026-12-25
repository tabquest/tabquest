import { Trash2 } from 'lucide-react';
import { removeWithUndo } from '@/actions/applyChange';
import { toggleTaskWithUndo } from '@/actions/taskActions';
import { dueTime, hasClockTime } from '@/domain/tasks';
import type { Task } from '@/storage/records';
import { classNames } from '@/ui/classNames';
import { IconButton } from '@/ui/IconButton';

const formatDue = (due: string): string =>
  new Date(dueTime(due)).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    ...(hasClockTime(due) ? { hour: 'numeric', minute: '2-digit' } : {}),
  });

export interface TaskItemProps {
  task: Task;
  isOverdue: boolean;
  onEdit: () => void;
}

export const TaskItem = ({ task, isOverdue, onEdit }: TaskItemProps) => {
  const isDone = task.doneAt !== null;
  return (
    <li className="group flex min-h-11 items-center gap-3 rounded-lg px-3 hover:bg-well">
      <input
        type="checkbox"
        aria-label={`Done: ${task.title}`}
        className="tick"
        checked={isDone}
        onChange={() => void toggleTaskWithUndo(task)}
      />
      <button
        type="button"
        onClick={onEdit}
        className={classNames('min-w-0 flex-1 truncate py-2 text-left', isDone && 'text-soft line-through')}
        title={task.title}
      >
        {task.title}
      </button>
      {task.due && (
        <span className={classNames('shrink-0 text-sm', isOverdue ? 'font-semibold text-warn' : 'text-soft')}>
          {formatDue(task.due)}
        </span>
      )}
      <IconButton
        label="Delete task"
        className="opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
        onClick={() => void removeWithUndo('task', task, task.title)}
      >
        <Trash2 size={16} />
      </IconButton>
    </li>
  );
};
