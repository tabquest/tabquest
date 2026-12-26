import { describe, expect, it } from 'vitest';
import { migrateV1, V1_RAW_KEY } from '@/migration/migrateV1';
import { Database } from '@/storage/database';
import { memoryArea } from '../support/memoryArea';
import { makeLock } from '../support/testDatabase';
import { frozenV1, fullV1 } from '../support/v1Data';

const NOW = new Date('2026-12-24T12:00:00').getTime();

describe('migrateV1', () => {
  it('writes v2 records, a raw copy, and never touches v1', async () => {
    const area = memoryArea();
    const report = await migrateV1(area, frozenV1(fullV1), makeLock(), NOW);
    expect(report).toMatchObject({ fromV1: true, seen: false });
    expect((area.items[V1_RAW_KEY] as { values: unknown }).values).toEqual(fullV1);
    const s = await new Database(area, makeLock()).load();
    expect(s.unreadable).toEqual([]);
    expect([s.link, s.note, s.task, s.dock].map((x) => Object.keys(x).length)).toEqual([2, 2, 5, 2]);
  });
  it('running twice, or in two tabs at once, changes nothing', async () => {
    const area = memoryArea();
    const lock = makeLock();
    await Promise.all([
      migrateV1(area, frozenV1(fullV1), lock, NOW),
      migrateV1(area, frozenV1(fullV1), lock, NOW + 5),
    ]);
    const first = structuredClone(area.items);
    await migrateV1(area, frozenV1(fullV1), lock, NOW + 9);
    expect(area.items).toEqual(first);
  });
  it('does not bring back something deleted in v2', async () => {
    const area = memoryArea();
    await migrateV1(area, frozenV1(fullV1), makeLock(), NOW);
    await area.remove(['note:n1']);
    await migrateV1(area, frozenV1(fullV1), makeLock(), NOW);
    expect(area.items['note:n1']).toBeUndefined();
  });
  it('is not marked done when a write fails, and finishes on the next try', async () => {
    const area = memoryArea();
    const set = area.set;
    let calls = 0;
    area.set = async (items) => {
      if (++calls === 2) throw new Error('quota');
      return set(items);
    };
    await expect(migrateV1(area, frozenV1(fullV1), makeLock(), NOW)).rejects.toThrow('quota');
    expect(area.items.meta).toBeUndefined();
    await migrateV1(area, frozenV1(fullV1), makeLock(), NOW);
    expect(Object.keys(area.items).filter((k) => k.startsWith('task:'))).toHaveLength(5);
  });
  it('notices when the store silently loses an item', async () => {
    const area = memoryArea();
    const set = area.set;
    area.set = async (items) => {
      const { 'note:n1': _lost, ...rest } = items;
      return set(rest);
    };
    await expect(migrateV1(area, frozenV1(fullV1), makeLock(), NOW)).rejects.toThrow('1 items');
    expect(area.items.meta).toBeUndefined();
  });
  it('someone from 1.x gets the new default look, whatever theme they had', async () => {
    const area = memoryArea();
    await migrateV1(area, frozenV1({ settings: '{"theme":"cyber_neon"}' }), makeLock(), NOW);
    const { settings } = await new Database(area, makeLock()).load();
    expect(settings).toMatchObject({ scene: 'auto', accent: 'scene', look: { palette: 'violet' } });
  });
  it('a fresh install gets no v1 leftovers', async () => {
    const area = memoryArea();
    expect(await migrateV1(area, frozenV1({}), makeLock(), NOW)).toMatchObject({ fromV1: false, seen: true });
    const state = await new Database(area, makeLock()).load();
    expect(state.settings).toMatchObject({ city: '', look: { palette: 'violet', photoBlur: 2 } });
    expect(Object.keys(state.dock)).toHaveLength(5);
    expect(area.items[V1_RAW_KEY]).toBeUndefined();
    await area.remove(Object.keys(area.items).filter((key) => key.startsWith('dock:')));
    await migrateV1(area, frozenV1({}), makeLock(), NOW);
    expect(Object.keys(area.items).filter((key) => key.startsWith('dock:'))).toEqual([]);
  });
});
