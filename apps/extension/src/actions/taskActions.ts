import { parseDueText } from '@/domain/dueText';
import { dueTime, hasClockTime, newTask, type TaskPlace, toggleTask, undoTypedDue } from '@/domain/tasks';
import type { Task } from '@/storage/records';
import { showToast } from '@/ui/toastStore';
import { applyChange } from './applyChange';

export const toggleTaskWithUndo = async (task: Task): Promise<void> => {
  const saved = await applyChange(toggleTask(task.id));
  if (saved && task.doneAt === null)
    showToast(`Done: ${task.title}`, () => void applyChange(toggleTask(task.id)));
};

const describeDue = (due: string): string =>
  new Date(dueTime(due)).toLocaleString([], {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    ...(hasClockTime(due) ? { hour: 'numeric', minute: '2-digit' } : {}),
  });

/** Reads a date or time off the end of the text, else uses the one in `place`. Undo keeps the words as typed. */
export const addTypedTask = async (typed: string, place: TaskPlace = {}): Promise<boolean> => {
  const { title, due } = parseDueText(typed);
  const fallbackDue = place.due ?? null;
  const task = newTask(title, { ...place, due: due ?? fallbackDue });
  const saved = await applyChange(() => task && { put: { task: [task] } });
  if (saved && task && due) {
    showToast(
      `${title.slice(0, 60)}: ${describeDue(due)}`,
      () => void applyChange(undoTypedDue(task.id, { title, due, typed, fallbackDue })),
    );
  }
  return saved;
};

export const deleteTasksWithUndo = async (tasks: Task[]): Promise<void> => {
  if (await applyChange(() => ({ remove: { task: tasks.map((task) => task.id) } })))
    showToast(`Deleted ${tasks.length} done tasks`, () => void applyChange(() => ({ put: { task: tasks } })));
};
