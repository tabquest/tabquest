import { parseDueText } from '@/domain/dueText';
import { dueTime, hasClockTime, newTask, toggleTask } from '@/domain/tasks';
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

/** Reads a date or time off the end of the text. Undo keeps the words as typed instead. */
export const addTypedTask = async (typed: string, listId: string | null = null): Promise<boolean> => {
  const { title, due } = parseDueText(typed);
  const task = newTask(title, { due, listId });
  const saved = await applyChange(() => task && { put: { task: [task] } });
  if (saved && task && due) {
    const asTyped: Task = { ...task, title: typed.trim(), due: null };
    showToast(
      `${title.slice(0, 60)}: ${describeDue(due)}`,
      () => void applyChange(() => ({ put: { task: [asTyped] } })),
    );
  }
  return saved;
};

export const deleteTasksWithUndo = async (tasks: Task[]): Promise<void> => {
  if (await applyChange(() => ({ remove: { task: tasks.map((task) => task.id) } })))
    showToast(`Deleted ${tasks.length} done tasks`, () => void applyChange(() => ({ put: { task: tasks } })));
};
