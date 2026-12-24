import { migrateV1 } from './migration/run';
import { ext } from './platform/browser';
import { db } from './storage';
import { webLock } from './storage/db';

/**
 * Loads saved data, moving v1 data over first if that has not happened yet.
 * A failed move is returned, not thrown: v1 data is still intact and the next tab tries again.
 */
export const start = async (): Promise<Error | null> => {
  const { meta } = await db.load();
  if (!ext || meta.migration) return null;
  let problem: Error | null = null;
  try {
    await migrateV1(db.area, localStorage, webLock);
  } catch (e) {
    console.error(e);
    problem = e as Error;
  }
  await db.load();
  return problem;
};
