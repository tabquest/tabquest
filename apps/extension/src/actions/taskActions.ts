import { parseDueText } from '@/domain/dueText';
import { dueTime, hasClockTime, newTask, setTaskDone, type TaskPlace, undoTypedDue } from '@/domain/tasks';
import type { Task } from '@/storage/records';
import { showToast } from '@/ui/toastStore';
import { applyChange } from './applyChange';

export const toggleTaskWithUndo = async (task: Task): Promise<void> => {
  const isDone = task.doneAt === null;
  if ((await applyChange(setTaskDone(task.id, isDone))) && isDone)
    showToast(`Done: ${task.title}`, () => void applyChange(setTaskDone(task.id, false)));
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
  const fallbackDue = place.due ?? null;
  const { title, due } = parseDueText(typed, new Date(), fallbackDue);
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
