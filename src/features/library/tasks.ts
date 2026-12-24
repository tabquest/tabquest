import { stamp, type Change, type State } from '../../storage/db';
import type { Task } from '../../storage/schema';

/** A bare date means any time that day; a date with a time is exact. Both are local time. */
export const dueTime = (due: string): number =>
  new Date(due.length === 10 ? `${due}T23:59:59` : due).getTime();
export const hasClock = (due: string | null): due is string => !!due && due.length > 10;

const dayStart = (now: Date) => new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

export interface DueGroups {
  overdue: Task[];
  today: Task[];
}
const soonest = (a: Task, b: Task) => dueTime(a.due!) - dueTime(b.due!);

export const openTasks = (s: State): Task[] => Object.values(s.task).filter((t) => t.doneAt === null);

export const dueGroups = (s: State, now = new Date()): DueGroups => {
  const start = dayStart(now);
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
  const dated = openTasks(s).filter((t) => t.due && !Number.isNaN(dueTime(t.due)));
  return {
    overdue: dated.filter((t) => dueTime(t.due!) < start).sort(soonest),
    today: dated.filter((t) => dueTime(t.due!) >= start && dueTime(t.due!) < end).sort(soonest),
  };
};

const remindable = (s: State) => openTasks(s).filter((t) => hasClock(t.due) && !t.reminded);
export const ringing = (s: State, now = Date.now()): Task[] => remindable(s).filter((t) => dueTime(t.due!) <= now);
export const nextReminder = (s: State, now = Date.now()): number | null =>
  remindable(s)
    .map((t) => dueTime(t.due!))
    .filter((at) => at > now)
    .sort((a, b) => a - b)[0] ?? null;

export const addTask =
  (title: string, over: Partial<Pick<Task, 'listId' | 'due'>> = {}) =>
  (): Change | null =>
    title.trim()
      ? { put: { task: [{ ...stamp(), title: title.trim(), listId: null, due: null, doneAt: null, reminded: false, ...over }] } }
      : null;

export const editTask =
  (id: string, edit: Partial<Task>) =>
  (s: State): Change | null => {
    const t = s.task[id];
    if (!t) return null;
    const moved = 'due' in edit && edit.due !== t.due;
    return { put: { task: [{ ...t, ...edit, ...(moved ? { reminded: false } : {}) }] } };
  };

export const toggleTask = (id: string) => (s: State): Change | null =>
  s.task[id] ? editTask(id, { doneAt: s.task[id].doneAt === null ? Date.now() : null })(s) : null;

export const localStamp = (at: number): string => {
  const d = new Date(at);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

/** Tasks in a deleted list go to the Inbox, open or done. */
export const deleteList = (id: string) => (s: State): Change => ({
  remove: { list: [id] },
  put: { task: Object.values(s.task).filter((t) => t.listId === id).map((t) => ({ ...t, listId: null })) },
});
export const deleteCollection = (id: string) => (s: State): Change => ({
  remove: { collection: [id] },
  put: { link: Object.values(s.link).filter((l) => l.collectionId === id).map((l) => ({ ...l, collectionId: null })) },
});
