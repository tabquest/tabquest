import type { Quest, Task } from '../../storage/schema';
import { db } from '../../storage';
import type { Change, State } from '../../storage/db';
import { act, attempt, say } from '../../ui/toast';
import { addTask, dueTime, hasClock, toggleTask } from '../library/tasks';
import { parseWhen } from '../library/when';
import * as M from '../quests/model';

const finished = (quest: Quest) => say(`Summit reached: ${quest.title}`, () => void act(M.editQuest(quest.id, (q) => (q.status === 'done' ? { status: quest.status, doneAt: null } : {}))));

export const finish = async (quest: Quest): Promise<boolean> => {
  const ok = await act(M.finishQuest(quest.id));
  if (ok) finished(quest);
  return ok;
};

export const waitingNote = (quest: Quest) => `“${quest.title.slice(0, 60)}” is now waiting. Three quests stay open at once.`;

/** For changes that put a quest in front. Says so when that sends another one to waiting. */
export const bringToFront = async (decide: (s: State) => Change | null): Promise<boolean> => {
  let pushed: Quest | undefined;
  const ok = await attempt(db.tx(decide).then((change) => (pushed = M.sentToWaiting(change))));
  if (pushed) say(waitingNote(pushed));
  return ok;
};

export const complete = async (task: Task): Promise<void> => {
  if ((await act(toggleTask(task.id))) && task.doneAt === null) say(`Done: ${task.title}`, () => void act(toggleTask(task.id)));
};

/** Reads a date or time off the end of the text. Undo keeps the words as typed instead. */
export const quickTask = async (typed: string, listId: string | null = null): Promise<boolean> => {
  const { title, due } = parseWhen(typed);
  const add = addTask(title, { due, listId })();
  const ok = await act(() => add);
  const task = add?.put?.task?.[0];
  if (ok && task && due) {
    const when = new Date(dueTime(due)).toLocaleString([], { weekday: 'long', month: 'short', day: 'numeric', ...(hasClock(due) ? { hour: 'numeric', minute: '2-digit' } : {}) });
    say(`${title.slice(0, 60)}: ${when}`, () => void act(() => ({ put: { task: [{ ...task, title: typed.trim(), due: null }] } })));
  }
  return ok;
};
