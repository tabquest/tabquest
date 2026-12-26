import type { StoredItems } from '@/storage/area';
import { Database, type Lock } from '@/storage/database';
import { memoryArea } from './memoryArea';

/** One queue, like the browser's own lock across tabs. */
export const makeLock = (): Lock => {
  let tail: Promise<unknown> = Promise.resolve();
  return (work) => {
    const run = tail.then(work, work);
    tail = run.catch(() => {});
    return run;
  };
};

/** `openAnother` is a second tab on the same storage. */
export const openTestDatabase = async (items: StoredItems = {}) => {
  const area = memoryArea(items);
  const lock = makeLock();
  const openAnother = async () => {
    const database = new Database(area, lock);
    await database.load();
    return database;
  };
  return { area, db: await openAnother(), openAnother };
};
