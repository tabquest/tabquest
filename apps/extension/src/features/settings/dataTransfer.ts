import { makeBackup, readBackup, restoreBackup } from '@/domain/backup';
import { importBookmarks } from '@/domain/browserBookmarks';
import { toLocalDate } from '@/domain/dates';
import { V1_RAW_KEY } from '@/migration/migrateV1';
import { askPermission, ext } from '@/platform/browser';
import { downloadJson } from '@/platform/download';
import { db } from '@/storage/store';

const today = () => toLocalDate(new Date());

export const downloadBackup = (): void =>
  downloadJson(`tabquest-backup-${today()}.json`, makeBackup(db.getState()));

export const downloadOriginalV1Data = async (): Promise<void> => {
  const items = await db.area.getAll();
  downloadJson(`tabquest-v1-original-${today()}.json`, items[V1_RAW_KEY] ?? {});
};

/** Resolves to what to tell the person. */
export const restoreFromFile = async (file: File): Promise<string> => {
  const { added, unreadable } = await restoreBackup(db, readBackup(await file.text()));
  return `${added} items restored${unreadable ? `, ${unreadable} could not be read` : ''}`;
};

/** Resolves to what to tell the person. */
export const importBrowserBookmarks = async (): Promise<string> => {
  if (!ext) throw new Error('Only works in the installed extension.');
  if (!(await askPermission('bookmarks'))) return 'Nothing imported';
  const change = await db.update(importBookmarks(await ext.bookmarks.getTree()));
  const count = change?.put?.link?.length ?? 0;
  return count === 1 ? '1 bookmark imported' : `${count} bookmarks imported`;
};
