import { starterSites } from '@/domain/favouriteSites';
import type { StorageArea, StoredItems } from '@/storage/area';
import type { Lock } from '@/storage/database';
import { parseRecordKey, recordKey } from '@/storage/recordKeys';
import { DEFAULT_SETTINGS, type MigrationReport, type RecordKind } from '@/storage/records';
import { parseMeta, parseRecord } from '@/storage/validation';
import { convertV1, V1_DATA_KEYS, V1_MARKER_KEYS } from './convertV1';
import type { RawV1 } from './v1Reader';

/** Where the untouched v1 text is kept, for the person to download. */
export const V1_RAW_KEY = 'v1:raw';

/** Read-only on purpose: the type has no way to write or delete a v1 key. */
export type ReadOnlyV1 = Pick<Storage, 'getItem'>;

const nothingToMove = (now: number): MigrationReport => ({
  at: now,
  fromV1: false,
  moved: { bookmarks: 0, notes: 0, tasks: 0, favourites: 0 },
  rescued: 0,
  failed: [],
  skipped: 0,
  seen: true,
});

const readRawV1 = (v1: ReadOnlyV1): RawV1 => {
  const raw: RawV1 = {};
  for (const key of [...V1_DATA_KEYS, ...V1_MARKER_KEYS]) {
    const value = v1.getItem(key);
    if (value !== null) raw[key] = value;
  }
  return raw;
};

const isSaved = (items: StoredItems, key: string): boolean => {
  const parsed = parseRecordKey(key);
  return parsed ? parseRecord(parsed.kind, parsed.id, items[key]) !== null : key in items;
};

/**
 * Moves v1 localStorage into the v2 store, once.
 *
 * 1. copy the raw text   2. convert   3. write what is missing   4. read back and compare
 * 5. only then mark it done. A crash at any point is safe: the next tab simply starts again.
 */
export const migrateV1 = (
  area: StorageArea,
  v1: ReadOnlyV1,
  lock: Lock,
  now = Date.now(),
): Promise<MigrationReport> =>
  lock(async () => {
    const before = await area.getAll();
    const meta = parseMeta(before.meta);
    if (meta.migration) return meta.migration;

    const finish = async (migration: MigrationReport, initial: StoredItems = {}) => {
      await area.set({ ...initial, meta: { ...meta, migration } });
      return migration;
    };

    const raw = readRawV1(v1);
    if (!Object.keys(raw).length) {
      // Seed only a new profile, in the same write as the one-time migration marker.
      const initial: StoredItems = {};
      if (!Object.keys(before).length) {
        initial.settings = { ...DEFAULT_SETTINGS, city: 'Chennai' };
        for (const site of starterSites()) initial[recordKey('dock', site.id)] = site;
      }
      return finish(nothingToMove(now), initial);
    }
    if (!(V1_RAW_KEY in before)) await area.set({ [V1_RAW_KEY]: { savedAt: now, values: raw } });

    const { records, settings, report } = convertV1(raw, now);
    const wanted: StoredItems = { settings };
    for (const [kind, rows] of Object.entries(records))
      for (const record of rows) wanted[recordKey(kind as RecordKind, record.id)] = record;

    const missing = Object.fromEntries(Object.entries(wanted).filter(([key]) => !(key in before)));
    if (Object.keys(missing).length) await area.set(missing);

    const after = await area.getAll();
    const lost = Object.keys(wanted).filter((key) => !isSaved(after, key));
    if (lost.length) throw new Error(`Move from v1 is incomplete: ${lost.length} items did not save.`);

    return finish({ at: now, ...report, seen: false });
  });
