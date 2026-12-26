import { migrateV1 } from '@/migration/migrateV1';
import { ext } from '@/platform/browser';
import { webLock } from '@/storage/database';
import { db } from '@/storage/store';

/**
 * Loads saved data, moving v1 data over first if that has not happened yet.
 * A failed move is returned, not thrown: v1 data is still intact and the next tab tries again.
 */
export const loadSavedData = async (): Promise<Error | null> => {
  const { meta } = await db.load();
  if (meta.migration) return null;
  let problem: Error | null = null;
  try {
    // Preview the same first-run defaults in dev without reading the host page's storage.
    await migrateV1(db.area, ext ? localStorage : { getItem: () => null }, webLock);
  } catch (error) {
    console.error(error);
    problem = error instanceof Error ? error : new Error(String(error));
  }
  await db.load();
  return problem;
};
