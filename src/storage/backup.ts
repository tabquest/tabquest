import { KINDS, parseRecord, parseSettings, type Kind, type Records } from './schema';
import type { Change, Db, State } from './db';

export interface Backup {
  app: 'tabquest';
  format: 2;
  exportedAt: string;
  records: { [K in Kind]?: unknown[] };
  settings?: unknown;
}

export const makeBackup = (s: State): Backup => ({
  app: 'tabquest',
  format: 2,
  exportedAt: new Date().toISOString(),
  records: Object.fromEntries(KINDS.map((k) => [k, Object.values(s[k])])),
  settings: s.settings,
});

/** Throws with a readable message when the text is not a TabQuest backup. */
export const readBackup = (text: string): Backup => {
  let data: Partial<Backup>;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('This file is not a TabQuest backup.');
  }
  if (data?.app !== 'tabquest' || data.format !== 2 || typeof data.records !== 'object' || !data.records)
    throw new Error('This file is not a TabQuest backup.');
  return data as Backup;
};

/** Adds what is missing and keeps whichever copy of an item is newer. Never removes anything. */
export const restoreBackup = async (db: Db, backup: Backup): Promise<{ added: number; unreadable: number }> => {
  let added = 0;
  let unreadable = 0;
  await db.tx((s) => {
    added = 0;
    unreadable = 0;
    const put: Record<string, unknown[]> = {};
    for (const kind of KINDS) {
      const rows = backup.records[kind];
      put[kind] = (Array.isArray(rows) ? rows : []).flatMap((row) => {
        const id = (row as { id?: unknown } | null)?.id;
        const record = typeof id === 'string' ? parseRecord(kind, id, row) : null;
        if (!record) {
          unreadable++;
          return [];
        }
        const mine = (s[kind] as Record<string, Records[Kind]>)[record.id];
        if (mine && mine.updatedAt >= record.updatedAt) return [];
        added++;
        return [record];
      });
    }
    const change: Change = { put: put as Change['put'] };
    if (backup.settings) change.settings = { ...parseSettings(backup.settings), photo: s.settings.photo };
    return change;
  });
  return { added, unreadable };
};
