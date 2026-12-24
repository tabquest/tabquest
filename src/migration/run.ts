import type { Area, Items } from '../storage/area';
import type { Lock } from '../storage/db';
import { keyOf, parseMeta, parseRecord, splitKey, type Kind, type MigrationReport } from '../storage/schema';
import { convertV1, V1_DATA_KEYS, V1_MARKER_KEYS, type RawV1 } from './v1';

export const RAW_KEY = 'v1:raw';
/** Read-only on purpose: the type has no way to write or delete a v1 key. */
export type ReadOnlyV1 = Pick<Storage, 'getItem'>;

/**
 * Moves v1 localStorage into the v2 store, once.
 *
 * 1. copy the raw text   2. convert   3. write what is missing   4. read back and compare
 * 5. only then mark it done. A crash at any point is safe: the next tab simply starts again.
 */
export const migrateV1 = (area: Area, v1: ReadOnlyV1, lock: Lock, now = Date.now()): Promise<MigrationReport> =>
  lock(async () => {
    const before = await area.getAll();
    const meta = parseMeta(before.meta);
    if (meta.migration) return meta.migration;

    const finish = async (report: MigrationReport) => {
      await area.set({ meta: { ...meta, migration: report } });
      return report;
    };

    const raw: RawV1 = {};
    for (const key of [...V1_DATA_KEYS, ...V1_MARKER_KEYS]) {
      const value = v1.getItem(key);
      if (value !== null) raw[key] = value;
    }
    if (!Object.keys(raw).length)
      return finish({
        at: now,
        fromV1: false,
        moved: { bookmarks: 0, notes: 0, tasks: 0, favourites: 0 },
        rescued: 0,
        failed: [],
        skipped: 0,
        seen: true,
      });

    if (!(RAW_KEY in before)) await area.set({ [RAW_KEY]: { savedAt: now, values: raw } });

    const { records, settings, report } = convertV1(raw, now);
    const wanted: Items = { settings };
    for (const [kind, list] of Object.entries(records))
      for (const record of list) wanted[keyOf(kind as Kind, record.id)] = record;

    const missing = Object.fromEntries(Object.entries(wanted).filter(([key]) => !(key in before)));
    if (Object.keys(missing).length) await area.set(missing);

    const after = await area.getAll();
    const lost = Object.keys(wanted).filter((key) => {
      const at = splitKey(key);
      return at ? !parseRecord(at[0], at[1], after[key]) : !(key in after);
    });
    if (lost.length) throw new Error(`Move from v1 is incomplete: ${lost.length} items did not save.`);

    return finish({ at: now, ...report, seen: false });
  });
