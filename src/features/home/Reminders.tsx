import { BellRing } from 'lucide-react';
import { applyChange } from '@/actions/applyChange';
import { toggleTaskWithUndo } from '@/actions/taskActions';
import { toLocalDateTime } from '@/domain/dates';
import { dueReminders, editTask } from '@/domain/tasks';
import type { Task } from '@/storage/records';
import { useAppState } from '@/storage/useAppState';
import { Button } from '@/ui/Button';
import { useNow } from '@/ui/useNow';

const SNOOZE_MS = 60 * 60 * 1000;

const snooze = (task: Task) =>
  applyChange(
    editTask(task.id, { due: toLocalDateTime(new Date(Date.now() + SNOOZE_MS)) }),
    'Reminding you in an hour',
  );
const dismiss = (task: Task) => applyChange(editTask(task.id, { reminded: true }));

/** Reminders that are due. Stays until answered, unlike a toast. */
export const Reminders = () => {
  const now = useNow('minute').getTime();
  const tasks = dueReminders(useAppState(), now);
  if (!tasks.length) return null;
  return (
    <section role="alert" className="grid gap-2 rounded-xl bg-card px-5 py-3 ring-2 ring-accent">
      {tasks.map((task) => (
        <div key={task.id} className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <BellRing size={20} className="shrink-0 text-warn" />
          <span className="min-w-0 flex-1 font-bold break-words">{task.title}</span>
          <div className="flex gap-1">
            <Button look="quiet" onClick={() => void toggleTaskWithUndo(task)}>
              Done
            </Button>
            <Button look="quiet" onClick={() => void snooze(task)}>
              In an hour
            </Button>
            <Button look="quiet" onClick={() => void dismiss(task)}>
              Dismiss
            </Button>
          </div>
        </div>
      ))}
    </section>
  );
};
