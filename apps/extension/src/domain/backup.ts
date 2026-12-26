import type { AppState, Change, Database, RecordTables } from '@/storage/database';
import { isObject } from '@/storage/guards';
import { recordKey } from '@/storage/recordKeys';
import { type Quest, RECORD_KINDS, type RecordKind, type RecordMap } from '@/storage/records';
import { parseRecord, parseSettings } from '@/storage/validation';
import { isUntouchedStarter } from './favouriteSites';
import { activeQuests, MAX_ACTIVE_QUESTS } from './quests';

export interface Backup {
  app: 'tabquest';
  format: 2;
  exportedAt: string;
  records: { [K in RecordKind]?: unknown[] };
  settings?: unknown;
}

export const makeBackup = (state: AppState): Backup => ({
  app: 'tabquest',
  format: 2,
  exportedAt: new Date().toISOString(),
  records: Object.fromEntries(RECORD_KINDS.map((kind) => [kind, Object.values(state[kind])])),
  settings: state.settings,
});

const isBackup = (data: unknown): data is Backup =>
  isObject(data) &&
  data.app === 'tabquest' &&
  data.format === 2 &&
  typeof data.records === 'object' &&
  data.records !== null;

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

/** Throws with a readable message when the text is not a TabQuest backup. */
export const readBackup = (text: string): Backup => {
  const data = parseJson(text);
  if (!isBackup(data)) throw new Error('This file is not a TabQuest backup.');
  return data;
};

/** Restored quests take the free active places. The rest wait. */
const limitActiveQuests = (state: AppState, restored: Quest[]): Quest[] => {
  const restoredIds = new Set(restored.map((quest) => quest.id));
  let free = MAX_ACTIVE_QUESTS - activeQuests(state).filter((quest) => !restoredIds.has(quest.id)).length;
  return [...restored]
    .sort((a, b) => a.rank - b.rank)
    .map((quest): Quest => {
      if (quest.status !== 'active') return quest;
      free--;
      return free < 0 ? { ...quest, status: 'waiting' } : quest;
    });
};

export interface RestoreResult {
  added: number;
  unreadable: number;
}

/**
 * Records of one kind that are missing here or newer in the backup.
 * One whose copy here is damaged is left out: that copy is never overwritten, and must not stop the rest.
 */
const recordsToRestore = <K extends RecordKind>(
  kind: K,
  rows: unknown,
  mine: RecordTables[K],
  damagedKeys: string[],
) => {
  const records: RecordMap[K][] = [];
  let unreadable = 0;
  for (const row of Array.isArray(rows) ? rows : []) {
    const id: unknown = isObject(row) ? row.id : undefined;
    const record = typeof id === 'string' ? parseRecord(kind, id, row) : null;
    if (!record || damagedKeys.includes(recordKey(kind, record.id))) unreadable++;
    else if (record.updatedAt > (mine[record.id]?.updatedAt ?? Number.NEGATIVE_INFINITY))
      records.push(record);
  }
  return { records, unreadable };
};

/** Starter favourites nobody touched make way for the favourites in the backup. */
const replacedStarters = (state: AppState, rows: unknown): string[] => {
  if (!Array.isArray(rows)) return [];
  const restoredIds = new Set(rows.map((row) => isObject(row) && row.id));
  return Object.values(state.dock)
    .filter((site) => isUntouchedStarter(site) && !restoredIds.has(site.id))
    .map((site) => site.id);
};

/** Adds what is missing and keeps whichever copy of an item is newer. Never removes what a person made. */
export const restoreBackup = async (db: Database, backup: Backup): Promise<RestoreResult> => {
  let result: RestoreResult = { added: 0, unreadable: 0 };
  await db.update((state) => {
    result = { added: 0, unreadable: 0 };
    const put: NonNullable<Change['put']> = {};
    for (const kind of RECORD_KINDS) {
      const { records, unreadable } = recordsToRestore(
        kind,
        backup.records[kind],
        state[kind],
        state.unreadable,
      );
      Object.assign(put, { [kind]: records });
      result.added += records.length;
      result.unreadable += unreadable;
    }
    put.quest = limitActiveQuests(state, put.quest ?? []);
    const remove = { dock: replacedStarters(state, backup.records.dock) };
    const change: Change = { put, remove, keepTimes: true };
    if (backup.settings) change.settings = { ...parseSettings(backup.settings), photo: state.settings.photo };
    return change;
  });
  return result;
};
