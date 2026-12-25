import { IconButton } from '@tabquest/ui/button';
import { Checkbox } from '@tabquest/ui/checkbox';
import { cn } from '@tabquest/ui/lib/cn';
import { Trash2 } from 'lucide-react';
import { removeWithUndo } from '@/actions/applyChange';
import { toggleTaskWithUndo } from '@/actions/taskActions';
import { dueTime, hasClockTime } from '@/domain/tasks';
import type { Task } from '@/storage/records';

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
    <li className="group -mx-3 flex min-h-11 items-center gap-3 rounded-lg px-3 hover:bg-muted">
      <Checkbox
        aria-label={`Done: ${task.title}`}
        checked={isDone}
        onChange={() => void toggleTaskWithUndo(task)}
      />
      <button
        type="button"
        onClick={onEdit}
        className={cn(
          'min-w-0 flex-1 truncate py-2 text-left',
          isDone && 'text-muted-foreground line-through',
        )}
        title={task.title}
      >
        {task.title}
      </button>
      {task.due && (
        <span className={cn('shrink-0 text-sm', isOverdue ? 'text-destructive' : 'text-muted-foreground')}>
          {formatDue(task.due)}
        </span>
      )}
      <IconButton
        label="Delete task"
        className="tip-end opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
        onClick={() => void removeWithUndo('task', task, task.title)}
      >
        <Trash2 size={16} />
      </IconButton>
    </li>
  );
};
