import type { AppState, Change, Decide } from '@/storage/database';
import { newRecordBase } from '@/storage/identity';
import type { Task } from '@/storage/records';
import { startOfDay } from './dates';

type DatedTask = Task & { due: string };

/** A bare date means any time that day; a date with a time is exact. Both are local time. */
export const dueTime = (due: string): number =>
  new Date(due.length === 10 ? `${due}T23:59:59` : due).getTime();

export const hasClockTime = (due: string | null): due is string => due !== null && due.length > 10;

const isDated = (task: Task): task is DatedTask => !!task.due && !Number.isNaN(dueTime(task.due));
const soonestFirst = (a: DatedTask, b: DatedTask) => dueTime(a.due) - dueTime(b.due);

export const openTasks = (state: AppState): Task[] =>
  Object.values(state.task).filter((task) => task.doneAt === null);

export interface DueTasks {
  overdue: Task[];
  today: Task[];
}

export const dueTasks = (state: AppState, now = new Date()): DueTasks => {
  const today = startOfDay(now);
  const tomorrow = startOfDay(now, 1);
  const dated = openTasks(state).filter(isDated).sort(soonestFirst);
  return {
    overdue: dated.filter((task) => dueTime(task.due) < today),
    today: dated.filter((task) => dueTime(task.due) >= today && dueTime(task.due) < tomorrow),
  };
};

/** Open tasks due on one day, YYYY-MM-DD. */
export const tasksDueOn = (state: AppState, day: string): Task[] =>
  openTasks(state)
    .filter(isDated)
    .filter((task) => task.due.startsWith(day))
    .sort(soonestFirst);

/** Every day that has an open task, as YYYY-MM-DD. */
export const dueDays = (state: AppState): Set<string> =>
  new Set(
    openTasks(state)
      .filter(isDated)
      .map((task) => task.due.slice(0, 10)),
  );

const awaitingReminder = (state: AppState) =>
  openTasks(state)
    .filter(isDated)
    .filter((task) => hasClockTime(task.due) && !task.reminded);

export const dueReminders = (state: AppState, now = Date.now()): Task[] =>
  awaitingReminder(state).filter((task) => dueTime(task.due) <= now);

export const nextReminderTime = (state: AppState, now = Date.now()): number | null =>
  awaitingReminder(state)
    .map((task) => dueTime(task.due))
    .filter((time) => time > now)
    .sort((a, b) => a - b)[0] ?? null;

export type TaskPlace = Partial<Pick<Task, 'listId' | 'due'>>;

/** Returns null for a blank title. */
export const newTask = (title: string, place: TaskPlace = {}): Task | null =>
  title.trim()
    ? {
        ...newRecordBase(),
        title: title.trim(),
        listId: null,
        due: null,
        doneAt: null,
        reminded: false,
        ...place,
      }
    : null;

export const addTask =
  (title: string, place: TaskPlace = {}) =>
  (): Change | null => {
    const task = newTask(title, place);
    return task && { put: { task: [task] } };
  };

export const editTask =
  (id: string, edit: Partial<Task>): Decide =>
  (state) => {
    const task = state.task[id];
    if (!task) return null;
    const next = { ...task, ...edit };
    if (next.due !== task.due) next.reminded = false;
    // The list may have been deleted in another tab while the task was being edited.
    // A task that already points to a damaged list keeps it, in case the list comes back.
    if (next.listId !== task.listId && next.listId && !state.list[next.listId]) next.listId = null;
    return { put: { task: [next] } };
  };

export interface TypedTask {
  /** What was read out of the text. */
  title: string;
  due: string;
  /** The words exactly as typed, and the date the task would have had without reading them. */
  typed: string;
  fallbackDue: string | null;
}

/** Takes back only the date that was read from the text. Anything changed since then stays. */
export const undoTypedDue =
  (id: string, { title, due, typed, fallbackDue }: TypedTask): Decide =>
  (state) => {
    const task = state.task[id];
    if (!task) return null;
    return editTask(id, {
      title: task.title === title ? typed.trim() : task.title,
      due: task.due === due ? fallbackDue : task.due,
    })(state);
  };

/** Says which state is wanted instead of flipping it, so two tabs doing the same do not cancel out. */
export const setTaskDone =
  (id: string, isDone: boolean): Decide =>
  (state) => {
    const task = state.task[id];
    if (!task || (task.doneAt !== null) === isDone) return null;
    return editTask(id, { doneAt: isDone ? Date.now() : null })(state);
  };
