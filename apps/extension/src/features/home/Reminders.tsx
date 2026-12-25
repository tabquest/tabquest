import { Button } from '@tabquest/ui/button';
import { BellRing } from 'lucide-react';
import { applyChange } from '@/actions/applyChange';
import { toggleTaskWithUndo } from '@/actions/taskActions';
import { toLocalDateTime } from '@/domain/dates';
import { dueReminders, editTask } from '@/domain/tasks';
import type { Task } from '@/storage/records';
import { useAppState } from '@/storage/useAppState';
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
    <section role="alert" className="grid gap-2 animate-deal rounded-xl bg-popover py-3 pr-4 pl-7">
      {tasks.map((task) => (
        <div key={task.id} className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <BellRing size={20} className="shrink-0 text-destructive" />
          <span className="min-w-0 flex-1 font-semibold break-words">{task.title}</span>
          <div className="flex gap-1">
            <Button variant="ghost" onClick={() => void toggleTaskWithUndo(task)}>
              Done
            </Button>
            <Button variant="ghost" onClick={() => void snooze(task)}>
              In an hour
            </Button>
            <Button variant="ghost" onClick={() => void dismiss(task)}>
              Dismiss
            </Button>
          </div>
        </div>
      ))}
    </section>
  );
};
