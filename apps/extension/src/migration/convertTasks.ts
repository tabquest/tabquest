import type { List, Task } from '@/storage/records';
import { createIdKeeper, toText, type V1Reader } from './v1Reader';

const DAY_MS = 24 * 60 * 60 * 1000;
/** The first version that showed every task. */
const SHOWS_ALL_TASKS = '1.6.1';
/** v1's own lists. Today is worked out from dates now, and Archive from `doneAt`. */
const BUILT_IN_LISTS = ['today', 'archive'];

const convertLists = (reader: V1Reader): List[] => {
  const keepId = createIdKeeper();
  return reader
    .readRows('taskFolders')
    .filter((folder) => !folder.isDefault && !BUILT_IN_LISTS.some((id) => id === folder.id))
    .map((folder, index) => ({
      id: keepId(folder, index),
      title: toText(folder.title) || 'Untitled',
      createdAt: reader.now,
      updatedAt: reader.now,
    }));
};

export interface ConvertedTasks {
  list: List[];
  task: Task[];
  /** Tasks v1 had stored but showed nowhere. */
  rescued: number;
}

export const convertTasks = (reader: V1Reader): ConvertedTasks => {
  const { now } = reader;
  const list = convertLists(reader);
  const listIds = new Set(list.map((item) => item.id));
  const today = new Date(now).setHours(0, 0, 0, 0);
  const keepId = createIdKeeper();
  const hidTasks = reader.isOlderThan(SHOWS_ALL_TASKS);
  let rescued = 0;

  const task = reader.readRows('tasks').map((row, index): Task => {
    const folder = toText(row.folder);
    const homes = [folder, toText(row.previousFolder), toText(row.originalFolder)];
    const due = toText(row.reminderDateTime) || null;
    const dueAt = due ? Date.parse(due) : Number.NaN;
    const done = row.completed === true;
    // Before that, v1's Today showed only tasks dated today; every other list matched on folder alone.
    const shownInV1 = done || listIds.has(folder) || (dueAt >= today && dueAt < today + DAY_MS);
    if (hidTasks && !shownInV1) rescued++;
    return {
      id: keepId(row, index),
      title: toText(row.title) || 'Untitled task',
      listId: homes.find((id) => listIds.has(id)) ?? null,
      due,
      doneAt: done ? reader.toTime(row.completedDate) : null,
      // Old reminders must not all go off on the first v2 tab.
      reminded: row.reminderSent === true || dueAt <= now,
      createdAt: reader.toTime(row.dateAdded),
      updatedAt: now,
    };
  });
  return { list, task, rescued };
};
